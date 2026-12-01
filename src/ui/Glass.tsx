import React, { useId, useState } from 'react';
import { LayoutChangeEvent, Platform, StyleSheet, View } from 'react-native';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, LinearGradient as SvgGrad, RadialGradient, Rect, Stop } from 'react-native-svg';
import { c } from '@/theme/tokens';

// Real iOS liquid glass where the phone supports it (iOS 26). Everywhere else: a real blur on the phone and a CSS backdrop blur on web.
// The tint on top is light on purpose: a dense tint hides the blur and the glass is no longer visible.
let nativeGlass = false;
try {
  nativeGlass = Platform.OS === 'ios' && isLiquidGlassAvailable();
} catch {
  nativeGlass = false;
}
export const hasLiquidGlass = nativeGlass;

// What makes a container read as glass on a dark page: a light sheen that runs from the top left corner, and a bright rim along the top edge.
function Sheen({ radius, rim }: { radius: number; rim: boolean }) {
  return (
    <>
      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0.06)']} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius }} />
      {rim ? <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', borderTopColor: 'rgba(255,255,255,0.34)' }} /> : null}
    </>
  );
}

export function GlassBackdrop({ radius, tint, frost }: { radius: number; tint?: string; frost?: number }) {
  if (Platform.OS === 'web') {
    return (
      <>
        <View
          pointerEvents="none"
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius, backgroundColor: tint ?? c.navBg, backdropFilter: 'blur(' + (frost ? Math.round(frost * 0.4) : 10) + 'px) saturate(140%)', WebkitBackdropFilter: 'blur(' + (frost ? Math.round(frost * 0.4) : 10) + 'px) saturate(140%)' } as never}
        />
        <Sheen radius={radius} rim={false} />
      </>
    );
  }
  if (nativeGlass) {
    return (
      <>
        {frost ? <BlurView intensity={frost} tint="dark" style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]} pointerEvents="none" /> : null}
        {/* a light base so the container shows on a dark page, then the real glass on top with a tint */}
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius, backgroundColor: 'rgba(255,255,255,0.07)' }} />
        <GlassView glassEffectStyle="regular" tintColor={tint ?? (frost ? 'rgba(30,32,38,0.35)' : 'rgba(255,255,255,0.1)')} colorScheme="dark" style={[StyleSheet.absoluteFill, { borderRadius: radius }]} pointerEvents="none" />
        <Sheen radius={radius} rim={false} />
      </>
    );
  }
  return (
    <>
      <BlurView intensity={frost ?? 55} tint="dark" style={{ position: 'absolute', inset: 0 } as never} />
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: tint ?? 'rgba(30,35,45,0.5)' }} />
      <Sheen radius={radius} rim={false} />
    </>
  );
}

// Liquid glass for popups and menus: a strong blur of what is behind, a light tint, a soft highlight that fades down from the top edge, and a bright rim along the top that thins out
// round the sides, so the surface reads as a thick pane of glass. Real iOS liquid glass where the phone has it. Put it as the first child of a rounded, clipped container.
export function LiquidSurface({ radius, dark = 0.3 }: { radius: number; dark?: number }) {
  return (
    <>
      <GlassBackdrop radius={radius} frost={90} tint="rgba(255,255,255,0.06)" />
      {dark ? <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(18,22,30,' + dark + ')' }} /> : null}
      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0)']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '48%' }} />
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', borderTopColor: 'rgba(255,255,255,0.42)' }} />
    </>
  );
}

// Progressive blur, as in the member app: stacked blur layers that get shorter, so the blur is strongest at the edge and fades to nothing.
// Only a very light wash of the page colour on top, so there is no solid colour and no hard line: what scrolls under it stays visible, just softly blurred.
export function ProgressiveBlur({ height, edge = 'top' }: { height: number; edge?: 'top' | 'bottom'; solid?: number }) {
  const top = edge === 'top';
  if (Platform.OS === 'web') {
    const mask = top
      ? 'linear-gradient(to bottom, #000 0%, rgba(0,0,0,0.6) 45%, transparent 100%)'
      : 'linear-gradient(to top, #000 0%, rgba(0,0,0,0.6) 45%, transparent 100%)';
    return (
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, height, [top ? 'top' : 'bottom']: 0 }}>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', maskImage: mask, WebkitMaskImage: mask } as never} />
        <LinearGradient colors={top ? [c.bg + '8C', c.bg + '00'] : [c.bg + '00', c.bg + '8C']} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
      </View>
    );
  }
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, height, [top ? 'top' : 'bottom']: 0 }}>
      {Platform.OS !== 'android'
        ? Array.from({ length: 12 }, (_, i) => (
            <BlurView key={i} intensity={4} tint="dark" style={{ position: 'absolute', left: 0, right: 0, height: height * Math.pow(1 - i / 12, 1.4), [top ? 'top' : 'bottom']: 0 } as never} />
          ))
        : null}
      <LinearGradient colors={top ? [c.bg + (Platform.OS === 'android' ? 'B3' : '4D'), c.bg + '00'] : [c.bg + '00', c.bg + (Platform.OS === 'android' ? 'B3' : '4D')]} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
    </View>
  );
}

// The thin gradient stroke of a card (member app CardEdge).
export function CardEdge({ radius, from = '#FFFFFF', to = '#FFFFFF', fromOpacity = 0.09, toOpacity = 0.015, width = 0.75 }: { radius: number; from?: string; to?: string; fromOpacity?: number; toOpacity?: number; width?: number }) {
  const id = 'ce' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const [box, setBox] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });
  return (
    <View pointerEvents="none" onLayout={onLayout} accessibilityElementsHidden style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      {box.w > 0 ? (
        <Svg width={box.w} height={box.h}>
          <Defs>
            <SvgGrad id={id} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={from} stopOpacity={fromOpacity} />
              <Stop offset="1" stopColor={to} stopOpacity={toOpacity} />
            </SvgGrad>
          </Defs>
          <Rect x={width / 2} y={width / 2} width={box.w - width} height={box.h - width} rx={Math.max(0, radius - width / 2)} ry={Math.max(0, radius - width / 2)} fill="none" stroke={`url(#${id})`} strokeWidth={width} />
        </Svg>
      ) : null}
    </View>
  );
}

// A soft glow (not a card gradient): a blurred spot of colour behind an icon or a photo.
export function SoftGlow({ color, size = 120, opacity = 0.5 }: { color: string; size?: number; opacity?: number }) {
  const id = 'sg' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg width={size} height={size} pointerEvents="none">
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0" stopColor={color} stopOpacity={opacity} />
          <Stop offset="0.2" stopColor={color} stopOpacity={opacity * 0.78} />
          <Stop offset="0.4" stopColor={color} stopOpacity={opacity * 0.46} />
          <Stop offset="0.6" stopColor={color} stopOpacity={opacity * 0.22} />
          <Stop offset="0.8" stopColor={color} stopOpacity={opacity * 0.07} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width={size} height={size} fill={`url(#${id})`} />
    </Svg>
  );
}
