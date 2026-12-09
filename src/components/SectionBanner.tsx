import React, { useId, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient as SvgGrad, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { ChevronRight } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { LinearGradient } from 'expo-linear-gradient';
import { SoftGlow } from '@/ui/Glass';

// A section opener with a solid object on the right: a title, one quiet line, and a tilted 3D illustration that runs off the corner.
export type HeroKind = 'trophy' | 'clipboard' | 'calendar' | 'swap' | 'people' | 'target' | 'flame' | 'check' | 'plans';
const RAMP = {
  gold: { light: '#FFEBB0', mid: '#FFC24D', dark: '#E0902A', deep: '#8A5410' },
  violet: { light: '#DCD4FF', mid: '#9B8CFF', dark: '#6A57E0', deep: '#3F2FA0' },
  blue: { light: '#C4E6FF', mid: '#58B0F7', dark: '#2A82D0', deep: '#175690' },
  green: { light: '#BFF5DF', mid: '#47D2A2', dark: '#1FA073', deep: '#0F6A4B' },
  orange: { light: '#FFD9B8', mid: '#FF9A4D', dark: '#E0702A', deep: '#8A3E10' },
};
export type Hue = keyof typeof RAMP;

export function Hero3D({ kind, hue, size = 104 }: { kind: HeroKind; hue: Hue; size?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const g = 'g' + uid;
  const r = RAMP[hue];
  const face = `url(#${g})`;
  const rim = { stroke: '#FFFFFF', strokeOpacity: 0.6, strokeWidth: 1.2, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <SvgGrad id={g} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={r.light} />
          <Stop offset="0.45" stopColor={r.mid} />
          <Stop offset="1" stopColor={r.dark} />
        </SvgGrad>
        <SvgGrad id={g + 'o'} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={RAMP.orange.light} />
          <Stop offset="0.45" stopColor={RAMP.orange.mid} />
          <Stop offset="1" stopColor={RAMP.orange.dark} />
        </SvgGrad>
      </Defs>
      <Ellipse cx="32" cy="60" rx="22" ry="3.5" fill={r.mid} opacity={0.3} />
      <G transform="rotate(-10 32 32)">
        {kind === 'trophy' ? (
          <G>
            <Path d="M17 12 H9 Q6 12 6 15 Q6 26 18 28" fill="none" stroke={r.deep} strokeWidth={4} strokeLinecap="round" transform="translate(0 3)" />
            <Path d="M47 12 H55 Q58 12 58 15 Q58 26 46 28" fill="none" stroke={r.deep} strokeWidth={4} strokeLinecap="round" transform="translate(0 3)" />
            <Path d="M17 12 H9 Q6 12 6 15 Q6 26 18 28" fill="none" stroke={face} strokeWidth={3} strokeLinecap="round" />
            <Path d="M47 12 H55 Q58 12 58 15 Q58 26 46 28" fill="none" stroke={face} strokeWidth={3} strokeLinecap="round" />
            <Rect x="28" y="38" width="8" height="10" fill={r.deep} />
            <Rect x="28" y="36" width="8" height="10" fill={face} {...rim} />
            <Rect x="18" y="48" width="28" height="8" rx="2.5" fill={r.deep} transform="translate(0 3)" />
            <Rect x="18" y="48" width="28" height="8" rx="2.5" fill={face} {...rim} />
            <Path d="M16 6 H48 V22 Q48 38 32 40 Q16 38 16 22 Z" fill={r.deep} transform="translate(0 3)" />
            <Path d="M16 6 H48 V22 Q48 38 32 40 Q16 38 16 22 Z" fill={face} {...rim} />
            <Path d="M32 13 L34.6 19 L41 19.6 L36.2 23.8 L37.6 30 L32 26.8 L26.4 30 L27.8 23.8 L23 19.6 L29.4 19 Z" fill="#FFFFFF" fillOpacity={0.92} />
            <Path d="M21 10 Q20 22 25 31" fill="none" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={2} strokeLinecap="round" />
          </G>
        ) : null}

        {kind === 'clipboard' ? (
          <G>
            <Rect x="12" y="10" width="40" height="48" rx="7" fill={r.deep} transform="translate(0 4)" />
            <Rect x="12" y="10" width="40" height="48" rx="7" fill={face} {...rim} />
            <Rect x="18" y="18" width="28" height="34" rx="3.5" fill="#FFFFFF" fillOpacity={0.94} />
            {[0, 1, 2].map((i) => (
              <G key={i}>
                <Path d={`M22 ${26 + i * 10} l2.6 2.8 l5 -5.6`} fill="none" stroke={r.dark} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
                <Rect x="35" y={25 + i * 10} width="8" height="2.6" rx="1.3" fill={r.mid} fillOpacity={0.55} />
              </G>
            ))}
            <Rect x="23" y="5" width="18" height="10" rx="4" fill={r.deep} transform="translate(0 2)" />
            <Rect x="23" y="5" width="18" height="10" rx="4" fill="#E9EDF5" stroke="#FFFFFF" strokeOpacity={0.7} strokeWidth={1} />
            <Circle cx="32" cy="10" r="2" fill={r.dark} />
          </G>
        ) : null}

        {kind === 'calendar' ? (
          <G>
            <Rect x="8" y="12" width="48" height="44" rx="9" fill={r.deep} transform="translate(0 4)" />
            <Rect x="8" y="12" width="48" height="44" rx="9" fill={face} {...rim} />
            <Rect x="12" y="26" width="40" height="26" rx="5" fill="#FFFFFF" fillOpacity={0.94} />
            {[0, 1, 2, 3].map((i) => [0, 1].map((j) => <Circle key={i + '-' + j} cx={18 + i * 9.4} cy={33 + j * 10} r={2} fill={i === 2 && j === 0 ? r.dark : '#C4CBD8'} />))}
            <Rect x="19" y="6" width="5" height="12" rx="2.5" fill="#E9EDF5" stroke="#FFFFFF" strokeOpacity={0.7} strokeWidth={1} />
            <Rect x="40" y="6" width="5" height="12" rx="2.5" fill="#E9EDF5" stroke="#FFFFFF" strokeOpacity={0.7} strokeWidth={1} />
          </G>
        ) : null}

        {kind === 'swap' ? (
          <G>
            <Path d="M8 16 H38 V9 L56 22 L38 35 V28 H8 Z" fill={r.deep} transform="translate(0 4)" />
            <Path d="M8 16 H38 V9 L56 22 L38 35 V28 H8 Z" fill={face} {...rim} />
            <Path d="M56 38 H26 V31 L8 44 L26 57 V50 H56 Z" fill={r.deep} transform="translate(0 4)" />
            <Path d="M56 38 H26 V31 L8 44 L26 57 V50 H56 Z" fill={face} {...rim} />
          </G>
        ) : null}

        {kind === 'plans' ? (
          <G>
            {/* the workout plan: a dumbbell */}
            <G transform="rotate(-18 24 24)">
              <Rect x="4" y="15" width="6" height="16" rx="2" fill={r.deep} transform="translate(0 3)" />
              <Rect x="9" y="9" width="8" height="28" rx="2.5" fill={r.deep} transform="translate(0 3)" />
              <Rect x="31" y="9" width="8" height="28" rx="2.5" fill={r.deep} transform="translate(0 3)" />
              <Rect x="38" y="15" width="6" height="16" rx="2" fill={r.deep} transform="translate(0 3)" />
              <Rect x="16" y="21" width="16" height="5" fill={r.deep} transform="translate(0 3)" />
              <Rect x="4" y="15" width="6" height="16" rx="2" fill={face} {...rim} />
              <Rect x="9" y="9" width="8" height="28" rx="2.5" fill={face} {...rim} />
              <Rect x="31" y="9" width="8" height="28" rx="2.5" fill={face} {...rim} />
              <Rect x="38" y="15" width="6" height="16" rx="2" fill={face} {...rim} />
              <Rect x="16" y="21" width="16" height="5" fill={face} {...rim} />
            </G>
            {/* the diet plan: an apple */}
            <Path d="M44 31 C52 28 61 34 59 44 C58 54 51 61 44 59 C37 61 30 54 29 44 C27 34 36 28 44 31 Z" fill="#8A3E10" transform="translate(0 3)" />
            <Path d="M44 31 C52 28 61 34 59 44 C58 54 51 61 44 59 C37 61 30 54 29 44 C27 34 36 28 44 31 Z" fill={'url(#' + g + 'o)'} {...rim} />
            <Path d="M44 30 C44 25 47 22 52 21 C52 26 49 29 44 30 Z" fill="#47D2A2" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={1} />
            <Path d="M35 38 Q34 44 37 49" fill="none" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={2} strokeLinecap="round" />
          </G>
        ) : null}

        {kind === 'target' ? (
          <G>
            <Circle cx="30" cy="36" r="24" fill={r.deep} transform="translate(0 3)" />
            <Circle cx="30" cy="36" r="24" fill={face} {...rim} />
            <Circle cx="30" cy="36" r="17" fill="#FFFFFF" fillOpacity={0.94} />
            <Circle cx="30" cy="36" r="11" fill={r.mid} />
            <Circle cx="30" cy="36" r="5" fill="#FFFFFF" fillOpacity={0.94} />
            <Path d="M31 35 L52 12" stroke={r.deep} strokeWidth={3.4} strokeLinecap="round" />
            <Path d="M31 35 L52 12" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" />
            <Path d="M46 10 L54 8 L52 16 Z" fill="#FFFFFF" />
          </G>
        ) : null}

        {kind === 'flame' ? (
          <G>
            <Path d="M32 5 C39 18 51 24 49 40 C47 53 39 59 32 59 C24 59 16 53 15 40 C14 31 21 27 23 19 C27 23 30 26 30 26 C30 19 30 11 32 5 Z" fill={r.deep} transform="translate(0 3)" />
            <Path d="M32 5 C39 18 51 24 49 40 C47 53 39 59 32 59 C24 59 16 53 15 40 C14 31 21 27 23 19 C27 23 30 26 30 26 C30 19 30 11 32 5 Z" fill={face} {...rim} />
            <Path d="M32 28 C36 35 41 38 40 46 C39 52 35 55 32 55 C28 55 24 52 24 46 C24 41 28 38 29 34 C31 36 32 37 32 37 Z" fill="#FFF3C9" fillOpacity={0.95} />
          </G>
        ) : null}

        {kind === 'check' ? (
          <G>
            <Circle cx="32" cy="34" r="25" fill={r.deep} transform="translate(0 3)" />
            <Circle cx="32" cy="34" r="25" fill={face} {...rim} />
            <Path d="M20 35 L28 43 L45 24" fill="none" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
          </G>
        ) : null}

        {kind === 'people' ? (
          <G>
            <Circle cx="20" cy="22" r="9" fill={r.deep} transform="translate(0 3)" />
            <Circle cx="20" cy="22" r="9" fill={face} {...rim} />
            <Path d="M4 52 Q4 36 20 36 Q36 36 36 52 Z" fill={r.deep} transform="translate(0 3)" />
            <Path d="M4 52 Q4 36 20 36 Q36 36 36 52 Z" fill={face} {...rim} />
            <Circle cx="44" cy="18" r="7" fill={r.deep} transform="translate(0 3)" />
            <Circle cx="44" cy="18" r="7" fill={face} {...rim} />
            <Path d="M32 46 Q32 31 44 31 Q58 31 58 46 Z" fill={r.deep} transform="translate(0 3)" />
            <Path d="M32 46 Q32 31 44 31 Q58 31 58 46 Z" fill={face} {...rim} />
          </G>
        ) : null}
      </G>
    </Svg>
  );
}

export function SectionBanner({ title, sub, kind, hue, onPress }: { title: string; sub: string; kind?: HeroKind; hue: Hue; onPress?: () => void }) {
  const glow = RAMP[hue].mid;
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : 'header'}
      accessibilityLabel={title + ', ' + sub}
      onPress={onPress}
      disabled={!onPress}
      style={{ marginTop: 0, marginBottom: 12, minHeight: kind ? 88 : 44, justifyContent: 'center' }}
    >
      {kind ? (
        <>
          <View pointerEvents="none" style={{ position: 'absolute', right: -4, top: -4 }}>
            <Hero3D kind={kind} hue={hue} size={96} />
          </View>
        </>
      ) : null}
      <View style={{ paddingRight: kind ? 96 : 0, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text accessibilityRole="header" numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 28, letterSpacing: -0.5, color: c.ink }}>{title}</Text>
          {onPress ? <ChevronRight size={18} color={c.muted} /> : null}
        </View>
        <Text numberOfLines={2} style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{sub}</Text>
      </View>
    </Pressable>
  );
}

// A section that stands on its own: full width, with room above and below. Only a section given a backdrop (Milestones, On your floor) gets a soft wash of its own colour that fades in at the top and out at the bottom, and room above and below,
// so it never runs into the sections around it. An optional backdrop (for example the floor mats) sits behind the content.
export function SectionBand({ hue, backdrop, backdropHeight, children }: { hue: Hue; backdrop?: React.ReactElement<{ w?: number; h?: number }>; backdropHeight?: number; children: React.ReactNode }) {
  const col = RAMP[hue].mid;
  const [box, setBox] = useState({ w: 0, h: 0 });
  // the colour and the drawing only cover the top of the section (about 30 percent, never less than the heading), and fade out below that
  const bh = backdropHeight ?? Math.max(130, box.h * 0.3);
  return (
    <View
      onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      style={{ marginHorizontal: -16, marginTop: backdrop ? 12 : 28, marginBottom: 0, paddingHorizontal: 16, paddingTop: backdrop ? 24 : 0, paddingBottom: backdrop ? 16 : 0, overflow: 'hidden' }}
    >
      {backdrop ? <LinearGradient pointerEvents="none" colors={[col + '00', col + '24', col + '10', col + '00']} locations={[0, 0.12, 0.6, 1]} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: bh }} /> : null}
      {backdrop && box.w > 0 ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, width: box.w, height: bh }}>
          {React.cloneElement(backdrop, { w: box.w, h: bh })}
        </View>
      ) : null}
      {backdrop ? <LinearGradient pointerEvents="none" colors={[c.bg, 'rgba(14,17,22,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 44 }} /> : null}
      {backdrop ? <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.18)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1 }} /> : null}
      {children}
    </View>
  );
}

// An abstract grid behind a section: fine lines, a few lit cells and nodes where lines cross, fading out toward the edges.
export function AbstractGrid({ hue, w = 430, h = 420 }: { hue: Hue; w?: number; h?: number }) {
  const col = RAMP[hue].mid;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const S = 28;
  const lit: [number, number, number][] = [[2, 1, 0.16], [3, 1, 0.08], [3, 2, 0.14], [7, 2, 0.1], [8, 3, 0.18], [9, 3, 0.08], [5, 5, 0.12], [1, 6, 0.1], [11, 5, 0.14], [12, 6, 0.08], [6, 8, 0.1], [9, 9, 0.16], [2, 10, 0.08], [13, 10, 0.12]];
  const nodes: [number, number][] = [[3, 2], [9, 4], [6, 6], [12, 7], [2, 8], [8, 10]];
  return (
    <Svg width={w} height={h} viewBox={'0 0 400 ' + (h * 400) / w} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} pointerEvents="none">
      <Defs>
        <SvgGrad id={'ag' + uid} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0E1116" stopOpacity="0.96" />
          <Stop offset="0.22" stopColor="#0E1116" stopOpacity="0" />
          <Stop offset="0.78" stopColor="#0E1116" stopOpacity="0" />
          <Stop offset="1" stopColor="#0E1116" stopOpacity="0.96" />
        </SvgGrad>
      </Defs>
      {Array.from({ length: 18 }, (_, i) => <Path key={'v' + i} d={'M' + i * S + ' 0 V420'} stroke={col} strokeOpacity={0.14} strokeWidth={1} />)}
      {Array.from({ length: 24 }, (_, i) => <Path key={'h' + i} d={'M-10 ' + i * S + ' H500'} stroke={col} strokeOpacity={0.14} strokeWidth={1} />)}
      {lit.map(([x, y, o], i) => <Rect key={'c' + i} x={x * S + 1} y={y * S + 1} width={S - 2} height={S - 2} fill={col} fillOpacity={o} />)}
      <Path d={'M0 ' + 5 * S + ' L' + 5 * S + ' 0'} stroke={col} strokeOpacity={0.3} strokeWidth={1} />
      <Path d={'M' + 6 * S + ' ' + 15 * S + ' L' + 14 * S + ' ' + 7 * S} stroke={col} strokeOpacity={0.3} strokeWidth={1} />
      {nodes.map(([x, y], i) => (
        <React.Fragment key={'n' + i}>
          <Circle cx={x * S} cy={y * S} r={5} fill={col} fillOpacity={0.18} />
          <Circle cx={x * S} cy={y * S} r={2} fill={col} fillOpacity={0.9} />
        </React.Fragment>
      ))}
      <Rect x="0" y="0" width="400" height={(h * 400) / w} fill={'url(#ag' + uid + ')'} />
    </Svg>
  );
}

// Behind on goals: a pace track. Curved lanes run across the section, a dotted line is the pace members need, and a few dots sit just behind it.
export function PaceTrack({ hue, w = 430, h = 420 }: { hue: Hue; w?: number; h?: number }) {
  const col = RAMP[hue].mid;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg width={w} height={h} viewBox={'0 0 400 ' + (h * 400) / w} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} pointerEvents="none">
      <Defs>
        <SvgGrad id={'pg' + uid} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0E1116" stopOpacity="0.96" />
          <Stop offset="0.22" stopColor="#0E1116" stopOpacity="0" />
          <Stop offset="0.78" stopColor="#0E1116" stopOpacity="0" />
          <Stop offset="1" stopColor="#0E1116" stopOpacity="0.96" />
        </SvgGrad>
      </Defs>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => {
        const y = 70 + i * 44;
        return <Path key={'l' + i} d={'M-10 ' + (y + 30) + ' C110 ' + (y - 26) + ' 290 ' + (y + 70) + ' 410 ' + (y + 10)} fill="none" stroke={col} strokeOpacity={i % 2 ? 0.1 : 0.2} strokeWidth={i % 2 ? 1 : 8} />;
      })}
      <Path d="M-10 340 L410 90" stroke={col} strokeOpacity={0.55} strokeWidth={1.4} strokeDasharray="2 7" strokeLinecap="round" />
      {[[80, 296], [150, 258], [220, 220], [290, 180], [350, 148]].map(([x, y], i) => (
        <React.Fragment key={'d' + i}>
          <Path d={'M' + x + ' ' + (y - 10) + ' V' + y} stroke={col} strokeOpacity={0.35} strokeWidth={1} />
          <Circle cx={x} cy={y} r={9} fill={col} fillOpacity={0.14} />
          <Circle cx={x} cy={y} r={3.4} fill={col} fillOpacity={0.75} />
        </React.Fragment>
      ))}
      <Rect x="0" y="0" width="400" height={(h * 400) / w} fill={'url(#pg' + uid + ')'} />
    </Svg>
  );
}

// Milestones: a celebration. Soft rays fan out from the top, with confetti and a few sparkles drifting across, fading out toward the edges.
export function Celebrate({ hue, w = 430, h = 420 }: { hue: Hue; w?: number; h?: number }) {
  const col = RAMP[hue].mid;
  const light = RAMP[hue].light;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const rays = Array.from({ length: 13 }, (_, i) => {
    const ang = (-80 + i * 13.3) * (Math.PI / 180);
    const wid = 0.05;
    const L = 520;
    const x1 = 200 + Math.sin(ang - wid) * L;
    const y1 = -20 + Math.cos(ang - wid) * L;
    const x2 = 200 + Math.sin(ang + wid) * L;
    const y2 = -20 + Math.cos(ang + wid) * L;
    return { d: 'M200 -20 L' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + ' Z', o: i % 2 ? 0.07 : 0.12 };
  });
  const confetti: [number, number, number, number, string][] = [
    [34, 70, 24, 0.9, light], [88, 150, -30, 0.7, '#FF9A4D'], [150, 54, 40, 0.8, col], [236, 96, -20, 0.9, '#9B8CFF'], [310, 60, 30, 0.8, light],
    [362, 132, -35, 0.7, col], [60, 250, 20, 0.7, '#47D2A2'], [330, 240, -25, 0.8, '#FF9A4D'], [120, 330, 35, 0.6, col], [270, 320, -15, 0.7, light],
    [24, 360, 15, 0.6, '#9B8CFF'], [372, 330, 30, 0.6, col],
  ];
  const sparks: [number, number, number][] = [[70, 110, 9], [300, 150, 7], [200, 40, 6], [345, 300, 8], [46, 300, 6]];
  return (
    <Svg width={w} height={h} viewBox={'0 0 400 ' + (h * 400) / w} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} pointerEvents="none">
      <Defs>
        <SvgGrad id={'cg' + uid} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0E1116" stopOpacity="0.96" />
          <Stop offset="0.22" stopColor="#0E1116" stopOpacity="0" />
          <Stop offset="0.78" stopColor="#0E1116" stopOpacity="0" />
          <Stop offset="1" stopColor="#0E1116" stopOpacity="0.96" />
        </SvgGrad>
      </Defs>
      {rays.map((r, i) => <Path key={'r' + i} d={r.d} fill={col} fillOpacity={r.o} />)}
      {confetti.map(([x, y, rot, o, fill], i) => (
        <Rect key={'f' + i} x={x} y={y} width={i % 3 === 0 ? 9 : 6} height={i % 3 === 0 ? 5 : 11} rx={1.5} fill={fill} fillOpacity={o * 0.7} transform={'rotate(' + rot + ' ' + x + ' ' + y + ')'} />
      ))}
      {confetti.slice(0, 5).map(([x, y], i) => <Circle key={'c' + i} cx={x + 34} cy={y + 46} r={2.4} fill={light} fillOpacity={0.5} />)}
      {sparks.map(([x, y, s], i) => (
        <Path key={'s' + i} d={'M' + x + ' ' + (y - s) + ' Q' + x + ' ' + y + ' ' + (x + s) + ' ' + y + ' Q' + x + ' ' + y + ' ' + x + ' ' + (y + s) + ' Q' + x + ' ' + y + ' ' + (x - s) + ' ' + y + ' Q' + x + ' ' + y + ' ' + x + ' ' + (y - s) + ' Z'} fill="#FFFFFF" fillOpacity={0.7} />
      ))}
      <Rect x="0" y="0" width="400" height={(h * 400) / w} fill={'url(#cg' + uid + ')'} />
    </Svg>
  );
}

// The floor of the gym from above, behind the "On your floor" cards: tiles and a few rubber mats.
export function FloorMats({ w = 430, h = 460 }: { w?: number; h?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg width={w} height={h} viewBox={'0 0 400 ' + (h * 400) / w} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} pointerEvents="none">
      <Defs>
        <SvgGrad id={'fm' + uid} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0E1116" stopOpacity="0.9" />
          <Stop offset="0.16" stopColor="#0E1116" stopOpacity="0" />
          <Stop offset="0.5" stopColor="#0E1116" stopOpacity="0" />
          <Stop offset="1" stopColor="#0E1116" stopOpacity="1" />
        </SvgGrad>
      </Defs>
      {Array.from({ length: 21 }, (_, i) => <Path key={'v' + i} d={'M' + i * 20 + ' 0 V460'} stroke="#FFFFFF" strokeOpacity={0.045} strokeWidth={1} />)}
      {Array.from({ length: 24 }, (_, i) => <Path key={'h' + i} d={'M0 ' + i * 20 + ' H400'} stroke="#FFFFFF" strokeOpacity={0.045} strokeWidth={1} />)}
      {[
        { x: 12, y: 70, w: 176, h: 150, col: '#4C82F7' },
        { x: 204, y: 140, w: 184, h: 150, col: '#3CCB9A' },
        { x: 30, y: 270, w: 150, h: 140, col: '#8C7DFF' },
        { x: 214, y: 320, w: 170, h: 110, col: '#4C82F7' },
      ].map((m, i) => (
        <React.Fragment key={i}>
          <Rect x={m.x} y={m.y} width={m.w} height={m.h} rx={12} fill={m.col} fillOpacity={0.1} stroke={m.col} strokeOpacity={0.4} strokeWidth={1} />
          <Rect x={m.x + 8} y={m.y + 8} width={m.w - 16} height={m.h - 16} rx={8} fill="none" stroke="#FFFFFF" strokeOpacity={0.12} strokeWidth={1} strokeDasharray="4 4" />
          {Array.from({ length: Math.floor(m.h / 14) }, (_, k) => <Path key={k} d={'M' + (m.x + 14) + ' ' + (m.y + 14 + k * 14) + ' H' + (m.x + m.w - 14)} stroke="#FFFFFF" strokeOpacity={0.04} strokeWidth={1} />)}
        </React.Fragment>
      ))}
      <Circle cx="200" cy="230" r="46" fill="none" stroke="#FFFFFF" strokeOpacity={0.1} strokeWidth={1.2} />
      <Rect x="0" y="0" width="400" height={(h * 400) / w} fill={'url(#fm' + uid + ')'} />
    </Svg>
  );
}
