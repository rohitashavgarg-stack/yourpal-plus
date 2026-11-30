import React, { useRef, useState } from 'react';
import { Animated, Image, Modal, PanResponder, Platform, Pressable, View, useWindowDimensions } from 'react-native';
import { X } from 'lucide-react-native';
import { c } from '@/theme/tokens';

// A shared picture, full screen. Drag it anywhere, pinch (or scroll, or double tap) to zoom, and slide it down to put it back:
// the page behind stays visible and fades in as the picture moves away.
export function PhotoViewer({ uri, onClose }: { uri: string | null; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const pan = useRef(new Animated.ValueXY()).current;
  const zoom = useRef(new Animated.Value(1)).current;
  const st = useRef({ s: 1, x: 0, y: 0, d0: 0, s0: 1, last: 0 }).current;
  const [, force] = useState(0);
  const reset = () => { st.s = 1; st.x = 0; st.y = 0; pan.setValue({ x: 0, y: 0 }); zoom.setValue(1); };
  const close = () => { reset(); onClose(); };
  const dist = (t: readonly { pageX: number; pageY: number }[]) => Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
  const setScale = (v: number) => { st.s = Math.max(1, Math.min(5, v)); zoom.setValue(st.s); if (st.s === 1) { st.x = 0; st.y = 0; pan.setValue({ x: 0, y: 0 }); } };

  const resp = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => {
      st.d0 = 0; st.s0 = st.s;
      const now = Date.now();
      if (e.nativeEvent.touches.length === 1 && now - st.last < 280) setScale(st.s > 1 ? 1 : 2.5);
      st.last = now;
    },
    onPanResponderMove: (e, g) => {
      const t = e.nativeEvent.touches;
      if (t.length >= 2) {
        const d = dist(t as never);
        if (!st.d0) { st.d0 = d; st.s0 = st.s; }
        setScale(st.s0 * (d / st.d0));
        return;
      }
      pan.setValue({ x: st.x + g.dx, y: st.y + g.dy });
    },
    onPanResponderRelease: (_e, g) => {
      if (st.s <= 1.02 && (g.dy > 110 || g.vy > 1.2)) { Animated.timing(pan.y, { toValue: height, duration: 180, useNativeDriver: false }).start(close); return; }
      if (st.s <= 1.02) { st.x = 0; st.y = 0; Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start(); return; }
      st.x += g.dx; st.y += g.dy;
    },
  })).current;

  // The scrim fades the further the picture is pulled down, so the page shows through.
  const scrim = pan.y.interpolate({ inputRange: [0, height * 0.5], outputRange: [0.92, 0], extrapolate: 'clamp' });
  const wheel = Platform.OS === 'web' ? { onWheel: (e: { deltaY: number }) => { setScale(st.s - e.deltaY * 0.004); force((n) => n + 1); } } : {};

  return (
    <Modal visible={!!uri} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <View style={{ flex: 1 }} {...(wheel as object)}>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#000', opacity: scrim }} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }} {...resp.panHandlers}>
          {uri ? (
            <Animated.View style={{ transform: [{ translateX: pan.x }, { translateY: pan.y }, { scale: zoom }] }}>
              <Image source={{ uri }} accessibilityLabel="Shared picture" resizeMode="contain" style={{ width: width, height: height * 0.8 }} />
            </Animated.View>
          ) : null}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Close picture" onPress={close} style={{ position: 'absolute', top: 48, right: 16, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
          <X size={20} color={c.white} />
        </Pressable>
      </View>
    </Modal>
  );
}
