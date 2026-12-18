import React, { useEffect } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ClipboardList, House, MessageSquare, Search, Users } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { c, font, fontSizes } from '@/theme/tokens';
import { GlassBackdrop, hasLiquidGlass } from '@/ui/Glass';
import { useNavHidden } from '@/ui/navHide';
import { useRepo } from '@/state/store';

const BAR_H = 64;
const SHRINK = 16; // how much shorter the bar gets while scrolling
const PAD = 5;
const GAP = 8;
const ICON_SLOT = 52; // each tab's width once the bar is shrunk

type Item = { key: string; label: string; Icon: React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>; tab: boolean };
const ITEMS: Item[] = [
  { key: 'dashboard', label: 'Home', Icon: House, tab: true },
  { key: 'members', label: 'Members', Icon: Users, tab: true },
  { key: 'chat', label: 'Chat', Icon: MessageSquare, tab: true },
  { key: 'plans-page', label: 'Plans', Icon: ClipboardList, tab: false }, // Plans opens as its own page, so it is never the lit tab
];

// The new version of the bar: Home, Members, Chat and Plans in one pill, and Search as its own round button beside it.
// Plans and Search open full pages; only the three real tabs light up. Scrolling down shrinks the bar to its icons, like the old one.
export function NewNavBar({ active }: { active: string }) {
  const insets = useSafeAreaInsets();
  const [W, setW] = React.useState(0);
  const { threads } = useRepo();
  const unread = threads.reduce((a, t) => a + t.unread, 0);
  const hidden = useNavHidden();
  const none = useSharedValue(0);
  const t = hidden ?? none; // 0 at rest, 1 when shrunk
  const tabs = ITEMS.filter((i) => i.tab);
  const index = Math.max(0, tabs.findIndex((i) => i.key === active));
  const idx = useSharedValue(index);
  useEffect(() => { idx.value = withSpring(index, { damping: 15, stiffness: 150, mass: 0.9 }); }, [index, idx]);
  const baseBottom = Math.max(insets.bottom - 6, 14);
  const room = Math.max(0, W - 32);
  const fullPill = Math.max(0, room - GAP - BAR_H);
  const smallPill = ITEMS.length * ICON_SLOT + 2 * PAD + 2;
  const seg = (k: number) => { 'worklet'; return (fullPill + (smallPill - fullPill) * k - 2 * PAD - 2) / ITEMS.length; };
  const wrap = useAnimatedStyle(() => {
    const k = t.value;
    const group = fullPill + (smallPill - fullPill) * k + GAP + (BAR_H - SHRINK * k);
    return { paddingLeft: 16 + ((room - group) / 2) * k, bottom: baseBottom - 4 * k };
  });
  const pill = useAnimatedStyle(() => ({ width: fullPill + (smallPill - fullPill) * t.value, height: BAR_H - SHRINK * t.value, borderRadius: (BAR_H - SHRINK * t.value) / 2 }));
  const hl = useAnimatedStyle(() => {
    const s = seg(t.value);
    const h = BAR_H - SHRINK * t.value - 2 * PAD - 2;
    return { width: s, height: h, borderRadius: h / 2, transform: [{ translateX: idx.value * s }] };
  });
  const cell = useAnimatedStyle(() => ({ width: seg(t.value) }));
  const lab = useAnimatedStyle(() => ({ opacity: 1 - t.value, height: 14 * (1 - t.value), marginTop: -3 * t.value }));
  const round = useAnimatedStyle(() => ({ width: BAR_H - SHRINK * t.value, height: BAR_H - SHRINK * t.value, borderRadius: (BAR_H - SHRINK * t.value) / 2 }));
  const tap = () => { if (Platform.OS !== 'web') Haptics.selectionAsync(); };
  const shadow = hasLiquidGlass ? null : { shadowColor: c.shadow, shadowOpacity: 0.5, shadowRadius: 24, shadowOffset: { width: 0, height: 8 } };
  return (
    <Animated.View
      pointerEvents="box-none"
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={[{ position: 'absolute', left: 0, right: 0, paddingRight: 16, flexDirection: 'row', alignItems: 'flex-end', gap: GAP, zIndex: 44 }, wrap]}
    >
      <Animated.View accessibilityRole="tablist" style={[{ overflow: 'hidden', borderWidth: hasLiquidGlass ? 0 : 1, borderColor: c.navLine, ...shadow }, pill]}>
        <GlassBackdrop radius={32} frost={70} uikit />
        {hasLiquidGlass ? null : <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(20,24,31,0.72)' }} />}
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: PAD, top: PAD, backgroundColor: `${c.btn}D6` }, hl]} />
        <View style={{ flex: 1, flexDirection: 'row', padding: PAD }}>
          {ITEMS.map((it) => {
            const on = it.tab && it.key === active;
            const col = on ? c.white : 'rgba(243,244,246,0.95)';
            const badge = it.key === 'chat' ? unread : 0;
            return (
              <Animated.View key={it.key} style={cell}>
                <Pressable
                  accessibilityRole={it.tab ? 'tab' : 'button'}
                  accessibilityState={it.tab ? { selected: on } : undefined}
                  accessibilityLabel={it.label + (badge ? ', ' + badge + ' unread' : '')}
                  onPress={() => { tap(); router.navigate(('/' + it.key) as never); }}
                  style={({ pressed }) => ({ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, opacity: pressed ? 0.7 : 1 })}
                >
                  <View>
                    <it.Icon size={22} strokeWidth={on ? 2.3 : 1.9} color={col} />
                    {badge > 0 ? (
                      <View pointerEvents="none" style={{ position: 'absolute', top: -7, right: -9, minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 4, backgroundColor: '#FF3B30', alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ fontFamily: font.geist600, fontSize: 10.5, lineHeight: 13, color: '#FFFFFF' }}>{badge > 9 ? '9+' : badge}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Animated.Text numberOfLines={1} style={[{ fontFamily: font.geist600, fontSize: fontSizes.xs2, lineHeight: 14, color: col, overflow: 'hidden' }, lab]}>{it.label}</Animated.Text>
                </Pressable>
              </Animated.View>
            );
          })}
        </View>
      </Animated.View>
      <Animated.View style={[{ overflow: 'hidden', borderWidth: hasLiquidGlass ? 0 : 1, borderColor: c.navLine, ...shadow }, round]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Search"
          onPress={() => { tap(); router.navigate('/search' as never); }}
          style={({ pressed }) => ({ flex: 1, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.94 : 1 }] })}
        >
          <GlassBackdrop radius={32} frost={70} uikit />
          {hasLiquidGlass ? null : <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(20,24,31,0.72)' }} />}
          <View style={{ zIndex: 2 }}><Search size={24} strokeWidth={2} color={c.ink} /></View>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}
