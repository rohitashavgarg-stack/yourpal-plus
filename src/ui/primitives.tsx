import React from 'react';
import {
  Pressable,
  StyleProp,
  Text,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, LinearGradient as SvgGrad, Path, Polyline, Stop } from 'react-native-svg';
import { ChevronRight, Pin, X } from 'lucide-react-native';
import { c, font, radii } from '@/theme/tokens';
import { CardEdge, GlassBackdrop, hasLiquidGlass } from './Glass';
import { Image } from 'react-native';
import { photos } from '@/mock/photos';

type TxtV = 'title' | 'h1' | 'h2' | 'body' | 'sub' | 'label' | 'caps' | 'num';
const v: Record<TxtV, TextStyle> = {
  title: { fontFamily: font.outfit500, fontSize: 28, lineHeight: 37, color: c.ink },
  h1: { fontFamily: font.outfit600, fontSize: 21, lineHeight: 28, color: c.ink },
  h2: { fontFamily: font.outfit600, fontSize: 17, lineHeight: 24, color: c.ink },
  body: { fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.ink },
  sub: { fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted },
  label: { fontFamily: font.geist500, fontSize: 13, lineHeight: 18, color: c.ink },
  caps: {
    fontFamily: font.geist600,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 1.9,
    color: c.muted,
    textTransform: 'uppercase',
  },
  num: { fontFamily: font.outfit600, fontSize: 24, lineHeight: 30, color: c.ink },
};

export function Txt({
  variant = 'body',
  color,
  style,
  ...rest
}: TextProps & { variant?: TxtV; color?: string }) {
  return <Text {...rest} style={[v[variant], color ? { color } : null, style]} />;
}

export function Card({
  children,
  style,
  pad = 16,
  edge,
}: {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  pad?: number;
  edge?: string;
}) {
  return (
    <View
      style={[
        { borderRadius: radii.card, backgroundColor: c.card, overflow: 'hidden', ...(edge ? { borderWidth: 1, borderColor: edge } : null) },
        style,
      ]}
    >
      <View style={{ padding: pad }}>{children}</View>
      {edge ? null : <CardEdge radius={radii.card} />}
    </View>
  );
}

export type BtnKind = 'accent' | 'dark' | 'grey' | 'white' | 'ghost' | 'glassPrimary';
export function Button({
  label,
  onPress,
  kind = 'accent',
  height = 52,
  icon,
  style,
  flex,
  disabled,
}: {
  label: string;
  onPress?: () => void;
  kind?: BtnKind;
  height?: number;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  flex?: boolean;
  disabled?: boolean;
}) {
  // a disabled button is a solid, dimmer colour (not see-through), so nothing scrolling behind it shows through
  const solidOff = !!disabled && kind !== 'ghost';
  const bg = solidOff
    ? '#2A2F3A'
    : kind === 'accent' ? c.btn : kind === 'white' ? c.white : kind === 'glassPrimary' ? 'transparent' : kind === 'dark' ? c.surface2 : kind === 'grey' ? c.greyFill : 'transparent';
  const color = solidOff ? '#7C8493' : kind === 'white' || kind === 'glassPrimary' ? c.dark : kind === 'ghost' ? c.accent : c.white;
  const border = kind === 'ghost' ? c.accent : 'transparent';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      onPress={disabled ? undefined : onPress}
      style={({ pressed }) => [
        {
          height,
          minHeight: 44,
          borderRadius: radii.pill,
          overflow: 'hidden',
          backgroundColor: bg,
          borderWidth: 1,
          borderColor: border,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 8,
          paddingHorizontal: 16,
          opacity: disabled ? (solidOff ? 1 : 0.4) : pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        flex ? { flex: 1 } : null,
        style,
      ]}
    >
      {kind === 'glassPrimary' && !solidOff ? <GlassBackdrop radius={radii.pill} tint={c.white + 'EB'} /> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, zIndex: 2 }}>
      {icon}
      <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 20, color }}>{label}</Text>
      </View>
    </Pressable>
  );
}

export function Chip({
  label,
  active,
  icon,
  onPress,
  removable,
}: {
  label: string;
  active?: boolean;
  icon?: React.ReactNode;
  onPress?: () => void;
  /** A chip that is on and can be switched off: it shows a small cross after its label. */
  removable?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={removable && active ? 'Remove filter, ' + label : label}
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={{
        height: 44,
        minHeight: 44,
        borderRadius: radii.lg,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: active ? c.ink : 'transparent',
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: active ? c.ink : hasLiquidGlass ? 'transparent' : 'rgba(255,255,255,0.18)',
      }}
    >
      {active ? null : <GlassBackdrop radius={22} tint="rgba(255,255,255,0.1)" />}
      {icon ? <View style={{ zIndex: 2 }}>{icon}</View> : null}
      <Text
        style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: active ? c.dark : c.ink }}
      >
        {label}
      </Text>
      {removable && active ? <X size={16} color={c.dark} strokeWidth={2.5} /> : null}
    </Pressable>
  );
}

export function ChipRow({
  items,
  active,
  onPick,
  style,
}: {
  items: { key: string; label: string; icon?: (color: string) => React.ReactNode; on?: boolean; removable?: boolean }[];
  active: string;
  onPick?: (k: string) => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[{ marginHorizontal: -16 }, style]}
      contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}
    >
      {items.map((i) => (
        <Chip
          key={i.key}
          label={i.label}
          active={i.on ?? active === i.key}
          removable={i.removable}
          icon={i.icon?.((i.on ?? active === i.key) ? c.dark : c.ink)}
          onPress={() => onPick?.(i.key)}
        />
      ))}
    </ScrollView>
  );
}

export type Tone = 'good' | 'warn' | 'mute' | 'accent';
const toneMap: Record<Tone, { fill: string; text: string }> = {
  good: { fill: c.goodFill, text: c.good },
  warn: { fill: c.warnFill, text: c.amber },
  mute: { fill: c.muteFill, text: c.muted },
  accent: { fill: c.accentFill, text: c.accent },
};
export function Pill({
  label,
  tone = 'mute',
  dot = true,
  size = 28,
}: {
  label: string;
  tone?: Tone;
  dot?: boolean;
  size?: number;
}) {
  const t = toneMap[tone];
  return (
    <View
      style={{
        height: size,
        borderRadius: radii.pill,
        paddingHorizontal: 11,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 7,
        backgroundColor: t.fill,
        alignSelf: 'flex-start',
      }}
    >
      {dot ? <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.text }} /> : null}
      <Text style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: t.text }}>{label}</Text>
    </View>
  );
}

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const photo = photos[name];
  const [bad, setBad] = React.useState(false);
  if (photo && !bad)
    return <Image accessibilityLabel={name} source={photo} onError={() => setBad(true)} style={{ width: size, height: size, borderRadius: Math.round(size * 0.3), backgroundColor: c.avatar }} />;
  const ini = name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');
  return (
    <View
      accessibilityLabel={name}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.3),
        backgroundColor: c.avatar,
        borderWidth: 1,
        borderColor: c.line,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ fontFamily: font.outfit600, fontSize: size * 0.34, lineHeight: size * 0.44, color: c.ink }}>
        {ini}
      </Text>
    </View>
  );
}

export function MemberTile({
  name,
  w = 96,
  h = 118,
  radius = 18,
  children,
}: {
  name: string;
  w?: number;
  h?: number;
  radius?: number;
  children?: React.ReactNode;
}) {
  const ini = name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');
  const photo = photos[name];
  const [bad, setBad] = React.useState(false);
  if (photo && !bad)
    return (
      <View style={{ width: w, height: h, borderRadius: radius, overflow: 'hidden', backgroundColor: c.avatar }}>
        <Image accessibilityLabel={name} source={photo} onError={() => setBad(true)} style={{ width: w, height: h }} />
        {children}
      </View>
    );
  return (
    <LinearGradient
      colors={['#2A3350', '#171A22']}
      style={{ width: w, height: h, borderRadius: radius, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text style={{ fontFamily: font.outfit600, fontSize: Math.min(w, h) * 0.3, color: '#CFE0FF' }}>{ini}</Text>
      {children}
    </LinearGradient>
  );
}

export function ProgressBar({
  value,
  height = 5,
  tick,
  color = c.accent,
}: {
  value: number;
  height?: number;
  tick?: number;
  color?: string;
}) {
  return (
    <View style={{ height: Math.max(height, tick != null ? 16 : height), justifyContent: 'center' }}>
      <View style={{ height, borderRadius: height / 2, backgroundColor: c.track, overflow: 'hidden' }}>
        <View style={{ width: `${Math.min(1, Math.max(0, value)) * 100}%`, height, backgroundColor: color }} />
      </View>
      {tick != null ? (
        <View
          style={{
            position: 'absolute',
            left: `${tick * 100}%`,
            width: 2,
            height: 16,
            backgroundColor: c.amber,
            borderRadius: 1,
          }}
        />
      ) : null}
    </View>
  );
}

export function Sparkline({
  data,
  w = 120,
  h = 40,
  color = c.accent,
}: {
  data: number[];
  w?: number;
  h?: number;
  color?: string;
}) {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const pts = data.map((d, i) => [(i / (data.length - 1)) * (w - 6) + 3, h - 4 - ((d - min) / span) * (h - 10)]);
  const line = pts.map((p) => p.join(',')).join(' ');
  const area = `M${pts[0][0]},${h} L${pts.map((p) => p.join(',')).join(' L')} L${pts[pts.length - 1][0]},${h} Z`;
  const last = pts[pts.length - 1];
  return (
    <Svg width={w} height={h}>
      <Defs>
        <SvgGrad id="sg" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity="0.28" />
          <Stop offset="1" stopColor={color} stopOpacity="0" />
        </SvgGrad>
      </Defs>
      <Path d={area} fill="url(#sg)" />
      <Polyline points={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <Circle cx={last[0]} cy={last[1]} r={3.5} fill="#fff" />
    </Svg>
  );
}

export function Ring({ initials, value, size = 60 }: { initials: string; value: number; size?: number }) {
  const r = size / 2 - 3;
  const circ = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.track} strokeWidth={2} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={c.accent}
          strokeWidth={2}
          fill="none"
          strokeDasharray={`${circ * value} ${circ}`}
          strokeLinecap="round"
        />
      </Svg>
      <Text style={{ fontFamily: font.outfit600, fontSize: 20, lineHeight: 26, color: c.ink }}>{initials}</Text>
    </View>
  );
}

export function CapDivider({ label }: { label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 24, marginBottom: 12 }}>
      <View style={{ flex: 1, height: 1, backgroundColor: c.hair }} />
      <Txt variant="caps">{label}</Txt>
      <View style={{ flex: 1, height: 1, backgroundColor: c.hair }} />
    </View>
  );
}

export function Section({
  title,
  sub,
  onPress,
  children,
  id,
}: {
  title: string;
  sub?: string;
  onPress?: () => void;
  children?: React.ReactNode;
  id?: string;
}) {
  return (
    <View style={{ marginTop: 24 }} nativeID={id}>
      <Pressable
        accessibilityRole="header"
        onPress={onPress}
        disabled={!onPress}
        style={{ marginBottom: 12, minHeight: onPress ? 44 : 32, justifyContent: 'center' }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Txt variant="h1">{title}</Txt>
          {onPress ? <ChevronRight size={20} color={c.ink} /> : null}
        </View>
        {sub ? <Txt variant="sub">{sub}</Txt> : null}
      </Pressable>
      {children}
    </View>
  );
}

export function Rail({ children, snap, fit }: { children: React.ReactNode; snap?: number; fit?: boolean }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -16 }}
      contentContainerStyle={{ gap: 12, paddingHorizontal: 16, alignItems: fit ? 'flex-start' : 'stretch' }}
      snapToInterval={snap ? snap + 12 : undefined}
      decelerationRate="fast"
    >
      {children}
    </ScrollView>
  );
}

export function Hairline() {
  return <View style={{ height: 1, backgroundColor: c.hair }} />;
}

export function LinkRow({ label, onPress }: { label: string; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
    >
      <Txt variant="label" color={c.accent}>
        {label}
      </Txt>
      <ChevronRight size={18} color={c.accent} />
    </Pressable>
  );
}

export function PinButton({ pinned, name, onPress, top = 0 }: { pinned: boolean; name: string; onPress: () => void; top?: number }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={pinned ? 'Unpin ' + name : 'Pin ' + name}
      accessibilityState={{ selected: pinned }}
      style={{ position: 'absolute', top: top + 6, right: 6, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', zIndex: 5 }}
    >
      <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: pinned ? c.accentFill : c.surface2, borderWidth: 1, borderColor: pinned ? 'rgba(143,178,255,0.45)' : 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' }}>
        <Pin size={16} color={pinned ? c.accent : c.ink} fill={pinned ? c.accent : 'none'} />
      </View>
    </Pressable>
  );
}
