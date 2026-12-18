/* eslint-disable react-hooks/immutability -- reanimated shared values are written from scroll callbacks */
import React, { useEffect, useState, useId } from 'react';
import { Image, Platform, Pressable, Text, View, type ImageSourcePropType } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { Extrapolation, interpolate, useAnimatedReaction, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Circle, Defs, Mask, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Bell, ChevronDown, MoreHorizontal, X } from 'lucide-react-native';
import { router } from 'expo-router';
import { c, font, fontSizes, glow, GlowKey } from '@/theme/tokens';
import { programs } from '@/mock/data';
import { useStore } from '@/state/store';
import { useNotifs } from '@/mock/notifications';
import { ProfileAvatar } from '@/ui/ProfileAvatar';
import { PROGRAM_COLOR } from '@/ui/programColor';
import { CardEdge, GlassBackdrop, ProgressiveBlur, hasLiquidGlass } from './Glass';
import { useShrinkOnScroll } from './navHide';
import { Avatar, Txt } from './primitives';
import { goBack } from './nav';
import { dismissKeyboardOnOutsideTouch } from './keyboard';

// A soft white light from the top left corner of Home, behind the greeting. It stays put while the page scrolls.
export function TopLeftGlow() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 460 }}>
      <Svg width="100%" height="460">
        <Defs>
          <RadialGradient id="homeGlow" cx="0%" cy="0%" rx="95%" ry="75%" fx="0%" fy="0%">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.2" />
            <Stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0.07" />
            <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="460" fill="url(#homeGlow)" />
      </Svg>
    </View>
  );
}

// The bell with a round bite cut out of its top right corner, so the red unread dot sits in a clean gap on any background (glass, pink glow or plain).
// The paths are lucide's bell; the dot is 12 px with a 2 px gap, 8.5 px from the right edge of the 44 px button, and the icon is 19 px.
function BellCut({ cut }: { cut: boolean }) {
  const id = 'bellcut' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg width={19} height={19} viewBox="0 0 24 24" fill="none" stroke={c.ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      {cut ? (
        <Defs>
          <Mask id={id} x="0" y="0" width="24" height="24" maskUnits="userSpaceOnUse">
            <Rect x="0" y="0" width="24" height="24" fill="#FFFFFF" />
            <Circle cx="20.84" cy="1.9" r="10.1" fill="#000000" stroke="none" />
          </Mask>
        </Defs>
      ) : null}
      <Path mask={cut ? `url(#${id})` : undefined} d="M10.268 21a2 2 0 0 0 3.464 0" />
      <Path mask={cut ? `url(#${id})` : undefined} d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326" />
    </Svg>
  );
}

export function Glow({ k, rightOnly, leftOnly }: { k: GlowKey; rightOnly?: boolean; leftOnly?: boolean }) {
  const rgb = glow[k];
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 380 }}>
      <Svg width="100%" height="380">
        <Defs>
          <RadialGradient id="g1" cx="10%" cy="0%" rx="80%" ry="70%" fx="10%" fy="0%">
            <Stop offset="0" stopColor={`rgb(${rgb})`} stopOpacity="0.5" />
            <Stop offset="1" stopColor={`rgb(${rgb})`} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id="g2" cx="96%" cy="2%" rx="45%" ry="40%" fx="96%" fy="2%">
            <Stop offset="0" stopColor={`rgb(${rgb})`} stopOpacity="0.35" />
            <Stop offset="1" stopColor={`rgb(${rgb})`} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        {rightOnly ? null : <Rect x="0" y="0" width="100%" height="380" fill="url(#g1)" />}
        {leftOnly ? null : <Rect x="0" y="0" width="100%" height="380" fill="url(#g2)" />}
      </Svg>
      <LinearGradient colors={['rgba(14,17,22,0)', c.bg]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 180 }} />
    </View>
  );
}

// The member app's glass icon button: 44 px round, frosted, thin border and a soft grey gradient on web and Android.
export function GlassBtn({ children, onPress, label, size = 44, width }: { children: React.ReactNode; onPress?: () => void; label: string; size?: number; width?: number }) {
  const r = size / 2;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: width ?? size,
        height: size,
        borderRadius: r,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ scale: pressed ? 0.94 : 1 }],
      })}
    >
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: r, overflow: 'hidden' }}>
        <GlassBackdrop radius={r} frost={80} tint="rgba(255,255,255,0.1)" />
      </View>
      {hasLiquidGlass ? null : (
        <>
          <LinearGradient pointerEvents="none" colors={[c.glassFrom, c.glassTo]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: r }} />
          <CardEdge radius={r} fromOpacity={0.24} toOpacity={0.04} width={1} />
        </>
      )}
      <View style={{ zIndex: 2 }}>{children}</View>
    </Pressable>
  );
}

// The small round glass chevron beside the programme name: the same glass as every GlassBtn, only smaller, and drawn inside a larger press target.
function GlassChevron() {
  return (
    <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 13, overflow: 'hidden' }}>
        <GlassBackdrop radius={13} frost={80} tint="rgba(255,255,255,0.1)" />
      </View>
      {hasLiquidGlass ? null : (
        <>
          <LinearGradient pointerEvents="none" colors={[c.glassFrom, c.glassTo]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 13 }} />
          <CardEdge radius={13} fromOpacity={0.24} toOpacity={0.04} width={1} />
        </>
      )}
      <View style={{ zIndex: 2 }}>
        <ChevronDown size={16} color={c.ink} strokeWidth={2.4} />
      </View>
    </View>
  );
}

// The glass look of a GlassBtn without the button, for a shape that grows out of one (the popover that Cancel turns into)
export function GlassFace({ radius }: { radius: number }) {
  return (
    <>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
        <GlassBackdrop radius={radius} tint="rgba(255,255,255,0.1)" />
      </View>
      {hasLiquidGlass ? null : <LinearGradient pointerEvents="none" colors={[c.glassFrom, c.glassTo]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />}
    </>
  );
}

// Programme logo mark: round, accent, initials (the member app's ProgLogo).
// logo: the gym's own picture when it has one; otherwise its initials on a colour
function ProgLogo({ badge, size = 40, color = c.btn, logo }: { badge: string; size?: number; color?: string; logo?: ImageSourcePropType }) {
  if (logo) return <Image source={logo} accessibilityIgnoresInvertColors style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: c.dark, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.35)' }} />;
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: font.geist600, fontSize: size * 0.36, lineHeight: size * 0.46, color: c.white }}>{badge}</Text>
    </View>
  );
}

// Same header as the member app (GymHeader): programme logo and name with a glass chevron on the left, a glass bell and the profile photo on the right.
export function AppHeader() {
  const { programId, openSheet } = useStore();
  const p = programs.find((x) => x.id === programId);
  const many = programs.length > 1;
  const { unread } = useNotifs();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Pressable
        disabled={!many}
        onPress={() => openSheet('program')}
        accessibilityRole="button"
        accessibilityLabel={`Switch program, current: ${p ? p.gym : 'All programs'}`}
        style={{ flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 12, height: 52 }}
      >
        <ProgLogo badge={p?.badge ?? 'All'} color={PROGRAM_COLOR[p?.id ?? 'all']} logo={p?.logo} />
        <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.geist600, fontSize: fontSizes.xl, lineHeight: 26, letterSpacing: -0.4, color: c.ink }}>
          {p ? p.gym : 'All programs'}
        </Text>
        {many ? (
          <GlassChevron />
        ) : null}
      </Pressable>
      {/* the space between the name and the bell never closes up: a long name is cut short before the chevron reaches the bell */}
      <View style={{ flexGrow: 1, minWidth: 28 }} />
      <View style={{ width: 44, height: 44 }}>
        <GlassBtn label={unread ? 'Notifications, ' + unread + ' unread' : 'Notifications'} size={44} onPress={() => router.push('/notifications' as never)}>
          <BellCut cut={!!unread} />
        </GlassBtn>
        {unread ? <View style={{ position: 'absolute', top: 8, right: 9, width: 12, height: 12, borderRadius: 6, backgroundColor: '#FF3B30' }} pointerEvents="none" /> : null}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Profile" hitSlop={4} onPress={() => router.push('/profile' as never)}>
        <ProfileAvatar initials="VR" size={44} />
      </Pressable>
    </View>
  );
}

// The header of a page that opens from the bar: a back button where the programme switcher was, the title, and the gym's name small under it.
export function BackHeader({ title, sub }: { title: string; sub?: string }) {
  const { openSheet } = useStore();
  const many = programs.length > 1;
  const { unread } = useNotifs();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 52 }}>
      <GlassBtn label="Back" onPress={() => (router.canGoBack() ? router.back() : router.navigate('/dashboard' as never))}>
        <ArrowLeft size={20} color={c.ink} />
      </GlassBtn>
      <View style={{ flexShrink: 1 }}>
        <Text accessibilityRole="header" numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: fontSizes.xl, lineHeight: 26, letterSpacing: -0.4, color: c.ink }}>{title}</Text>
        {sub ? (
          <Pressable disabled={!many} onPress={() => openSheet('program')} accessibilityRole="button" accessibilityLabel={'Switch program, current: ' + sub} hitSlop={8} style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.geist400, fontSize: 15, lineHeight: 21, color: c.muted }}>{sub}</Text>
            {many ? <ChevronDown size={18} color={c.muted} strokeWidth={2.4} /> : null}
          </Pressable>
        ) : null}
      </View>
      <View style={{ flex: 1 }} />
      <View style={{ width: 44, height: 44 }}>
        <GlassBtn label={unread ? 'Notifications, ' + unread + ' unread' : 'Notifications'} size={44} onPress={() => router.push('/notifications' as never)}>
          <BellCut cut={!!unread} />
        </GlassBtn>
        {unread ? <View style={{ position: 'absolute', top: 8, right: 9, width: 12, height: 12, borderRadius: 6, backgroundColor: '#FF3B30' }} pointerEvents="none" /> : null}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Profile" hitSlop={4} onPress={() => router.push('/profile' as never)}>
        <ProfileAvatar initials="VR" size={44} />
      </Pressable>
    </View>
  );
}

// True while the sticky copy of a bar is pinned under the header. The in-page copy hides then, so there is only ever one bar on screen.
const PinCtx = React.createContext(false);
export function InPageBar({ children }: { children: React.ReactNode }) {
  const pinned = React.useContext(PinCtx);
  return <View pointerEvents={pinned ? 'none' : 'auto'} style={{ opacity: pinned ? 0 : 1 }}>{children}</View>;
}

// A tab page: large title (Geist regular 28, collapses into a centered compact title), the header, progressive blur under it,
// and a scroll that shrinks the floating nav. Same structure as the member app's TabScreen.
export function ScreenShell({
  glowKey,
  title,
  sub,
  sticky,
  children,
  scrollRef,
  pinAfter = 150,
  hero,
  backdrop,
  backHeader,
}: {
  glowKey?: GlowKey;
  title: string;
  sub?: string;
  sticky?: React.ReactNode;
  children: React.ReactNode;
  scrollRef?: React.RefObject<any>; // eslint-disable-line @typescript-eslint/no-explicit-any
  /** Scroll distance at which the in-page bar reaches the header and the sticky copy takes over. */
  pinAfter?: number;
  /** A header for the tab: the title big on the left, an illustration on the right. It eases away as the page scrolls. */
  hero?: { art: React.ReactNode; sub?: string };
  /** A picture behind the whole page (under the content, not in the header). */
  backdrop?: React.ReactNode;
  /** Replaces the programme switcher with a back button, the title and a small line under it. */
  backHeader?: { title: string; sub?: string };
}) {
  const ins = useSafeAreaInsets();
  const y = useSharedValue(0);
  const onScroll = useShrinkOnScroll(y);
  const [scrolled, setScrolled] = useState(false);
  const [pinOn, setPinOn] = useState(false);
  useAnimatedReaction(() => y.value > 6, (v, p) => { if (v !== p) scheduleOnRN(setScrolled, v); });
  const pa = useSharedValue(pinAfter);
  useEffect(() => {
    pa.value = pinAfter;
  }, [pinAfter, pa]);
  // the sticky bar appears exactly when the in-page bar has scrolled under the header, so only one of them is ever visible
  useAnimatedReaction(() => y.value > pa.value, (v, p) => { if (v !== p) scheduleOnRN(setPinOn, v); });
  const top = ins.top + 8;
  const compact = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [40, 70], [0, 1], Extrapolation.CLAMP) }));
  const large = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, 50], [1, 0], Extrapolation.CLAMP) }));
  const pinned = !!sticky && pinOn;
  const blurIn = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, 36], [0, 1], Extrapolation.CLAMP) }));
  // the hero: the title slides up and fades, the picture shrinks and fades a little faster, so the page settles under the header
  const heroTitle = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, 90], [1, 0], Extrapolation.CLAMP), transform: [{ translateY: interpolate(y.value, [0, 90], [0, -14], Extrapolation.CLAMP) }] }));
  const heroArt = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, 80], [1, 0], Extrapolation.CLAMP), transform: [{ scale: interpolate(y.value, [0, 90], [1, 0.78], Extrapolation.CLAMP) }, { translateY: interpolate(y.value, [0, 90], [0, 10], Extrapolation.CLAMP) }] }));
  return (
    <View onStartShouldSetResponderCapture={dismissKeyboardOnOutsideTouch} style={{ flex: 1, backgroundColor: c.bg }}>
      {glowKey ? <Glow k={glowKey} /> : null}
      {backdrop}
      {/* The blur sits behind the header (and the sticky bar when it is pinned) and fades out at the bottom: no hard edge, no solid bar. */}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: top + 56 + (pinned ? 68 : 0) + 28, zIndex: 2 }, blurIn]}>
        <ProgressiveBlur soft height={top + 56 + (pinned ? 68 : 0) + 28} solid={top + 56 + (pinned ? 68 : 0)} />
      </Animated.View>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: top, paddingHorizontal: 16, height: top + 56, justifyContent: 'center', zIndex: 3 }}>
        {backHeader ? <BackHeader title={backHeader.title} sub={backHeader.sub} /> : <AppHeader />}
      </View>
      {pinned ? (
        <View style={{ position: 'absolute', top: top + 56, left: 0, right: 0, zIndex: 3, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 }}>
          {sticky}
        </View>
      ) : null}
      <Animated.ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="always"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: top + 56, paddingBottom: 160 }}
      >
        {hero ? (
          <View style={{ height: 128, marginBottom: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Animated.View style={[{ flex: 1, paddingRight: 8, paddingTop: 16 }, heroTitle]}>
              <Text accessibilityRole="header" numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 34, lineHeight: 42, letterSpacing: -1.2, color: c.ink }}>{title}</Text>
              {hero.sub ? <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{hero.sub}</Text> : null}
            </Animated.View>
            <Animated.View pointerEvents="none" style={[{ width: 116, height: 116, marginRight: -4, alignItems: 'center', justifyContent: 'center' }, heroArt]}>{hero.art}</Animated.View>
          </View>
        ) : (
          <View style={{ height: 12 }} />
        )}
        <PinCtx.Provider value={pinned}>{children}</PinCtx.Provider>
      </Animated.ScrollView>
    </View>
  );
}

// Pushed pages (no nav): glass back button, centered compact title, more button (as the member app's SubPage).
export function PageHeader({ title, sub, onMore, moreIcon, moreLabel = 'More', backText, backGhost, right, extra = 0, person, onBack, close, onTitle }: { title?: string; sub?: string; onMore?: () => void; moreIcon?: React.ReactNode; moreLabel?: string; backText?: string; backGhost?: boolean; right?: React.ReactNode; extra?: number; person?: { name: string; onPress?: () => void }; onBack?: () => void; close?: boolean; onTitle?: () => void }) {
  const ins = useSafeAreaInsets();
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 20, paddingTop: ins.top + 8, height: ins.top + 8 + 56, paddingHorizontal: 16, justifyContent: 'center' }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: ins.top + 8 + 56 + extra + 28 }}>
        <ProgressiveBlur soft height={ins.top + 8 + 56 + extra + 28} solid={ins.top + 8 + 56 + extra} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {/* with backText the page is being edited: that word (Cancel) is a pill on the right, and the left stays empty so the title stays centred */}
        {backText ? (
          <View style={{ width: 88 }} />
        ) : (
          <GlassBtn label={close ? 'Close' : 'Back'} onPress={() => (onBack ? onBack() : goBack('/dashboard'))}>
            {close ? <X size={20} color={c.ink} /> : <ArrowLeft size={20} color={c.ink} />}
          </GlassBtn>
        )}
        {person ? (
          <Pressable accessibilityRole="button" accessibilityLabel={'Open ' + person.name} disabled={!person.onPress} onPress={person.onPress} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 44 }}>
            <Avatar name={person.name} size={40} />
            <View style={{ flexShrink: 1 }}>
              {title ? <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: fontSizes.lg, lineHeight: 24, color: c.ink }}>{title}</Text> : null}
              {sub ? <Txt variant="sub" style={{ fontSize: 12.5, lineHeight: 18 }}>{sub}</Txt> : null}
            </View>
          </Pressable>
        ) : (
          <Pressable disabled={!onTitle} accessibilityRole={onTitle ? 'button' : undefined} accessibilityLabel={onTitle ? 'Plan details, ' + (title ?? '') : undefined} onPress={onTitle} style={{ flex: 1, alignItems: 'center' }}>
            {title ? <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: fontSizes.lg, lineHeight: 24, color: c.ink }}>{title}</Text> : null}
            {sub ? <Txt variant="sub" style={{ fontSize: 12.5, lineHeight: 18 }}>{sub}</Txt> : null}
          </Pressable>
        )}
        {right}
        {backText && backGhost ? (
          <View style={{ width: 88, height: 44 }} />
        ) : backText ? (
          <GlassBtn label={backText} width={88} onPress={() => (onBack ? onBack() : goBack('/dashboard'))}>
            <Text style={{ fontFamily: font.geist600, fontSize: 15, color: c.ink }}>{backText}</Text>
          </GlassBtn>
        ) : onMore ? (
          <GlassBtn label={moreLabel} onPress={onMore}>
            {moreIcon ?? <MoreHorizontal size={20} color={c.ink} />}
          </GlassBtn>
        ) : !right ? (
          <View style={{ width: 44 }} />
        ) : null}
      </View>
    </View>
  );
}

export function BottomAction({ children }: { children: React.ReactNode }) {
  const ins = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 30 }}>
      <View style={{ paddingHorizontal: 16, paddingBottom: Math.max(ins.bottom, 12) + 16 }}>{children}</View>
    </View>
  );
}
