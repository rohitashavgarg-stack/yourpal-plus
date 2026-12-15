import React, { useId, useState } from 'react';
import { LayoutChangeEvent, Platform, StyleSheet, View } from 'react-native';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { NativeGlassLayer } from './NativeGlassLayer';
import { useNavigation } from 'expo-router';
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

// The system glass goes blank after its screen has been away (a tab switch detaches the native view), so it is built again each time the screen comes back.
type Nav = { addListener?: (e: string, cb: () => void) => () => void };
function useNav(): Nav | undefined {
  try { return useNavigation() as unknown as Nav; } catch { return undefined; }
}
function useRefreshOnFocus() {
  const [k, setK] = useState(0);
  const nav = useNav();
  React.useEffect(() => {
    if (!nav?.addListener) return;
    return nav.addListener('focus', () => setK((x) => x + 1));
  }, [nav]);
  return k;
}
// The system glass layer of a box (iOS 26): SwiftUI's glassEffect, behind the content.
// Only a strong colour is passed on (a selected pill lit white, say). The light tints the blur look needs are left out: the system glass is shown as it is, with nothing of ours on it.
function strongTint(t?: string): string | undefined {
  if (!t) return undefined;
  const m = /rgba?\([^)]*,\s*([\d.]+)\s*\)/.exec(t);
  if (m) return parseFloat(m[1]) >= 0.5 ? t : undefined;
  if (/^#[0-9a-f]{8}$/i.test(t)) return parseInt(t.slice(7), 16) / 255 >= 0.5 ? t : undefined;
  return undefined;
}
function GlassLayer({ radius, tint }: { radius: number; tint?: string }) {
  const k = useRefreshOnFocus();
  return <NativeGlassLayer key={k} radius={radius} tint={strongTint(tint)} />;
}

// What makes a container read as glass on a dark page: a light sheen that runs from the top left corner, and a bright rim along the top edge.
function Sheen({ radius, rim }: { radius: number; rim: boolean }) {
  return (
    <>
      <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0.06)']} locations={[0, 0.55, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius }} />
      {rim ? <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', borderTopColor: 'rgba(255,255,255,0.34)' }} /> : null}
    </>
  );
}

// A glass container. On iOS 26 the container IS the system glass (the content is its child): glass drawn as a layer inside a clipped view loses its effect, so nothing clips it.
// Elsewhere it is a clipped box with the blur behind the content. `tint` is for the phones and web without liquid glass.
export function GlassBox({ radius, style, tint, children }: { radius: number; style?: import('react-native').StyleProp<import('react-native').ViewStyle>; tint?: string; children?: React.ReactNode }) {
  if (nativeGlass) {
    return (
      <View style={[{ borderRadius: radius }, style]}>
        <GlassLayer radius={radius} />
        {children}
      </View>
    );
  }
  return (
    <View style={[{ borderRadius: radius, overflow: 'hidden' }, style]}>
      <GlassBackdrop radius={radius} tint={tint} />
      {children}
    </View>
  );
}

// `uikit`: for a box whose size is animated by Reanimated (the tab bar). The SwiftUI layer does not follow those size changes, so the plain system glass view is used there.
function UikitGlass({ radius }: { radius: number }) {
  const k = useRefreshOnFocus();
  return <GlassView key={k} glassEffectStyle="regular" colorScheme="dark" style={[StyleSheet.absoluteFill, { borderRadius: radius }]} pointerEvents="none" />;
}

export function GlassBackdrop({ radius, tint, frost, uikit }: { radius: number; tint?: string; frost?: number; uikit?: boolean }) {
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
  if (nativeGlass) return uikit ? <UikitGlass radius={radius} /> : <GlassLayer radius={radius} tint={tint} />;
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
export function LiquidSurface({ radius, dark = 0.3, uikit }: { radius: number; dark?: number; uikit?: boolean }) {
  // iOS 26: just the real liquid glass, lightly darkened. The fake highlight and rim below are for the phones and the web that have no liquid glass.
  if (nativeGlass) return uikit ? <UikitGlass radius={radius} /> : <GlassLayer radius={radius} />;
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
// A real progressive blur: several layers, each blurring harder toward the edge and fading out by its own band, so the content goes from sharp to soft without a line.
// solid: how far from the edge the tint stays strong (the header itself); below it the tint fades to nothing.
// soft: a page header that is on screen at the very top (a member's photo sits right under it), so the blur is light and the tint thin, and nothing is cut off.
export function ProgressiveBlur({ height, edge = 'top', solid, soft }: { height: number; edge?: 'top' | 'bottom'; solid?: number; soft?: boolean }) {
  const top = edge === 'top';
  const hold = Math.min(0.9, Math.max(0.3, (solid ?? height * 0.55) / height));
  if (Platform.OS === 'web') {
    const dir = top ? 'to bottom' : 'to top';
    // blur in px, then where the band is fully on and where it has faded out (share of the height)
    const layers: [number, number, number][] = soft ? [[10, hold * 0.4, hold * 0.8], [5, hold * 0.7, hold + (1 - hold) * 0.4], [2, hold, 1]] : [[32, hold * 0.55, hold * 0.95], [16, hold * 0.8, hold + (1 - hold) * 0.3], [8, hold, hold + (1 - hold) * 0.55], [4, hold + (1 - hold) * 0.2, hold + (1 - hold) * 0.8], [2, hold + (1 - hold) * 0.4, 1]];
    return (
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, height, [top ? 'top' : 'bottom']: 0 }}>
        {layers.map(([px, on, off]) => {
          const mask = 'linear-gradient(' + dir + ', #000 0%, #000 ' + Math.round(on * 100) + '%, transparent ' + Math.round(off * 100) + '%)';
          return <View key={px} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backdropFilter: 'blur(' + px + 'px)', WebkitBackdropFilter: 'blur(' + px + 'px)', maskImage: mask, WebkitMaskImage: mask } as never} />;
        })}
        <LinearGradient colors={soft ? (top ? [c.bg + '99', c.bg + '55', c.bg + '00'] : [c.bg + '00', c.bg + '55', c.bg + '99']) : top ? [c.bg + 'E6', c.bg + 'B8', c.bg + '00'] : [c.bg + '00', c.bg + 'B8', c.bg + 'E6']} locations={top ? [0, hold, 1] : [0, 1 - hold, 1]} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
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
      <LinearGradient colors={top ? [c.bg + (Platform.OS === 'android' ? 'D9' : '99'), c.bg + '00'] : [c.bg + '00', c.bg + (Platform.OS === 'android' ? 'D9' : '99')]} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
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
