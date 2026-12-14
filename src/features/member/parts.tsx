import React, { useState } from 'react';
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient as SvgGrad, Path, Stop } from 'react-native-svg';
import { c, font } from '@/theme/tokens';
import { CardEdge } from '@/ui/Glass';

// Small pieces the new member page is built from. One card look, one heading look, one set of number styles, so the four tabs read as one page.
export const FLAME = '#F2994A';

export function Box({ children, pad = 16, style, onPress, label }: { children: React.ReactNode; pad?: number; style?: StyleProp<ViewStyle>; onPress?: () => void; label?: string }) {
  const inner = (
    <View style={[{ borderRadius: 24, backgroundColor: c.card, padding: pad, overflow: 'hidden' }, style]}>
      {children}
      <CardEdge radius={24} />
    </View>
  );
  if (!onPress) return inner;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] })}>
      {inner}
    </Pressable>
  );
}

export function Sect({ title, action, onAction, first }: { title: string; action?: string; onAction?: () => void; first?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: first ? 0 : 28, marginBottom: 12 }}>
      <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: c.ink }}>{title}</Text>
      {action ? (
        <Pressable accessibilityRole="button" accessibilityLabel={action + ', ' + title} onPress={onAction} hitSlop={10}>
          <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.accent }}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Eyebrow({ children }: { children: string }) {
  return <Text accessibilityRole="header" style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 18, letterSpacing: 0.4, color: c.muted, marginTop: 24, marginBottom: 8, marginLeft: 4 }}>{children.toUpperCase()}</Text>;
}

const TONES = {
  good: { bg: c.goodFill, fg: c.good },
  warn: { bg: c.warnFill, fg: c.amber },
  blue: { bg: c.accentFill, fg: c.accent },
  grey: { bg: c.surface2, fg: c.muted },
  flame: { bg: 'rgba(242,153,74,0.18)', fg: FLAME },
};
export type Tone = keyof typeof TONES;
export function Tag({ text, tone = 'grey' }: { text: string; tone?: Tone }) {
  const t = TONES[tone];
  return (
    <View style={{ height: 24, borderRadius: 12, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: t.bg }}>
      <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 12, lineHeight: 17, color: t.fg }}>{text}</Text>
    </View>
  );
}

export function Big({ value, unit, size = 34 }: { value: string; unit?: string; size?: number }) {
  return (
    <Text style={{ fontFamily: font.geist400, fontSize: size, lineHeight: Math.round(size * 1.18), letterSpacing: -size / 34, color: c.ink }}>
      {value}
      {unit ? <Text style={{ fontFamily: font.geist400, fontSize: Math.round(size * 0.47), letterSpacing: 0, color: c.muted }}>{' ' + unit}</Text> : null}
    </Text>
  );
}

export const Small = ({ children, color, style }: { children: React.ReactNode; color?: string; style?: object }) => (
  <Text style={[{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: color ?? c.muted }, style]}>{children}</Text>
);
export const Title = ({ children, size = 15 }: { children: React.ReactNode; size?: number }) => (
  <Text style={{ fontFamily: font.geist600, fontSize: size, lineHeight: Math.round(size * 1.4), color: c.ink }}>{children}</Text>
);
export const Rule = () => <View style={{ height: 1, backgroundColor: c.line }} />;

// A button that is a small pill inside a card row
export function Mini({ label, onPress, kind = 'white', a11y }: { label: string; onPress: () => void; kind?: 'white' | 'grey' | 'accent'; a11y?: string }) {
  const bg = kind === 'white' ? c.white : kind === 'accent' ? c.btn : c.surface3;
  const fg = kind === 'white' ? c.dark : c.ink === c.white ? c.white : c.ink;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y ?? label} onPress={onPress} hitSlop={{ top: 4, bottom: 4 }} style={({ pressed }) => ({ height: 36, borderRadius: 18, paddingHorizontal: 16, backgroundColor: bg, justifyContent: 'center', opacity: pressed ? 0.85 : 1 })}>
      <Text style={{ fontFamily: font.geist600, fontSize: 13.5, lineHeight: 19, color: kind === 'accent' ? '#FFFFFF' : fg }}>{label}</Text>
    </Pressable>
  );
}

export function Ring({ pct, color, center, label, size = 64 }: { pct: number; color: string; center: string; label: string; size?: number }) {
  const r = (size - 10) / 2;
  const C = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, pct));
  return (
    <View accessible accessibilityLabel={label + ', ' + center} style={{ width: size + 12, alignItems: 'center', gap: 6 }}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} style={{ position: 'absolute' }}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.track} strokeWidth={6} fill="none" />
          {p > 0 ? <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray={`${C * p} ${C}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} /> : null}
        </Svg>
        <Text style={{ fontFamily: font.geist500, fontSize: 16, lineHeight: 22, color: c.ink }}>{center}</Text>
      </View>
      <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 17, color: c.muted }}>{label}</Text>
    </View>
  );
}

// A row of equal segments, one for each item: done, waiting, or open
export function Segs({ n, done, warn = 0, color = c.good }: { n: number; done: number; warn?: number; color?: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {Array.from({ length: n }, (_, i) => <View key={i} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: i < done - warn ? color : i < done ? c.amber : c.track }} />)}
    </View>
  );
}

// Bars: the current one is lit, the others are quieter; a dashed line marks the target
export function Bars({ values, max, cur, colorOf, target, labels, h = 84 }: { values: number[]; max: number; cur: number; colorOf: (v: number, i: number) => string; target?: number; labels?: string[]; h?: number }) {
  return (
    <View>
      <View style={{ height: h, flexDirection: 'row', alignItems: 'flex-end', gap: 7 }}>
        {target != null ? <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: (target / max) * h, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: c.accent, zIndex: 2 }} /> : null}
        {values.map((v, i) => (
          <View key={i} style={{ flex: 1, height: Math.max(4, (v / max) * h), borderRadius: 6, backgroundColor: colorOf(v, i), opacity: i === cur ? 1 : 0.55 }} />
        ))}
      </View>
      {labels ? (
        <View style={{ flexDirection: 'row', gap: 7, marginTop: 6 }}>
          {labels.map((l, i) => <Text key={i} style={{ flex: 1, textAlign: 'center', fontFamily: i === cur ? font.geist600 : font.geist400, fontSize: 11, lineHeight: 16, color: i === cur ? c.ink : c.muted }}>{l}</Text>)}
        </View>
      ) : null}
    </View>
  );
}

// A line with a dot at each point and a dashed aim
export function Line2({ pts, aim, color, h = 96 }: { pts: number[]; aim?: number; color: string; h?: number }) {
  const [w, setW] = useState(300);
  const all = aim != null ? [...pts, aim] : pts;
  const lo = Math.min(...all), hi = Math.max(...all);
  const pad = (hi - lo || 1) * 0.15;
  const a = lo - pad, b = hi + pad;
  const x = (i: number) => 6 + (i * (w - 12)) / Math.max(1, pts.length - 1);
  const y = (v: number) => 8 + ((b - v) / (b - a)) * (h - 16);
  const d = pts.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ');
  const area = d + ' L' + x(pts.length - 1) + ' ' + h + ' L' + x(0) + ' ' + h + ' Z';
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: h }}>
      <Svg width={w} height={h}>
        <Defs>
          <SvgGrad id="l2" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity="0.28" />
            <Stop offset="1" stopColor={color} stopOpacity="0" />
          </SvgGrad>
        </Defs>
        {aim != null ? <Line x1={0} x2={w} y1={y(aim)} y2={y(aim)} stroke={c.accent} strokeWidth={1.5} strokeDasharray="4 4" /> : null}
        <Path d={area} fill="url(#l2)" />
        <Path d={d} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        {pts.map((v, i) => <Circle key={i} cx={x(i)} cy={y(v)} r={i === pts.length - 1 ? 5 : 3} fill={i === pts.length - 1 ? color : c.card} stroke={color} strokeWidth={2} />)}
      </Svg>
    </View>
  );
}
