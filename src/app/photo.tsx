import React from 'react';
import { Platform, Pressable, View, useWindowDimensions } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolate, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { X } from 'lucide-react-native';
import { c } from '@/theme/tokens';

// A shared picture as its own page, opened over the app (a transparent page, so the screen behind stays visible).
// Drag it anywhere. Pinch, scroll or double tap to zoom. Slide it down to put it back: the page behind shows through as you pull.
export default function PhotoPage() {
  const { uri } = useLocalSearchParams<{ uri: string }>();
  const { width, height } = useWindowDimensions();
  const ins = useSafeAreaInsets();
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const sc = useSharedValue(1);
  const sx = useSharedValue(0);
  const sy = useSharedValue(0);
  const ss = useSharedValue(1);

  const close = () => router.back();
  const dismiss = () => { ty.value = withTiming(height, { duration: 200 }, (done) => { if (done) runOnJS(close)(); }); };

  const pan = Gesture.Pan()
    .minDistance(4)
    .onStart(() => { sx.value = tx.value; sy.value = ty.value; })
    .onUpdate((e) => { tx.value = sx.value + e.translationX; ty.value = sy.value + e.translationY; })
    .onEnd((e) => {
      if (sc.value <= 1.02) {
        if (e.translationY > 110 || e.velocityY > 900) { ty.value = withTiming(height, { duration: 200 }, (done) => { if (done) runOnJS(close)(); }); return; }
        tx.value = withSpring(0); ty.value = withSpring(0);
      }
    });
  const pinch = Gesture.Pinch()
    .onStart(() => { ss.value = sc.value; })
    .onUpdate((e) => { sc.value = Math.max(1, Math.min(5, ss.value * e.scale)); })
    .onEnd(() => { if (sc.value < 1.05) { sc.value = withSpring(1); tx.value = withSpring(0); ty.value = withSpring(0); } });
  const dbl = Gesture.Tap().numberOfTaps(2).onEnd(() => {
    if (sc.value > 1.05) { sc.value = withTiming(1); tx.value = withTiming(0); ty.value = withTiming(0); } else { sc.value = withTiming(2.5); }
  });
  const gesture = Gesture.Simultaneous(pan, pinch, dbl);

  const imgStyle = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: sc.value }] }));
  // The scrim thins out as the picture is pulled down, so the page behind shows through.
  const scrim = useAnimatedStyle(() => ({ opacity: interpolate(Math.abs(ty.value), [0, height * 0.5], [0.94, 0], 'clamp') }));
  const wheel = Platform.OS === 'web' ? { onWheel: (e: { deltaY: number }) => { sc.value = Math.max(1, Math.min(5, sc.value - e.deltaY * 0.004)); if (sc.value === 1) { tx.value = 0; ty.value = 0; } } } : {};

  return (
    <View style={{ flex: 1 }} {...(wheel as object)}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#000' }, scrim]} />
      <GestureDetector gesture={gesture}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.Image
            source={{ uri: uri as string }}
            accessibilityLabel="Shared picture"
            resizeMode="contain"
            // @ts-expect-error web only: stop the browser from dragging the image itself, which would swallow the drag
            draggable={false}
            style={[{ width, height: height * 0.8, userSelect: 'none' } as never, imgStyle]}
          />
        </View>
      </GestureDetector>
      <Pressable accessibilityRole="button" accessibilityLabel="Close picture" onPress={dismiss} style={{ position: 'absolute', top: Math.max(ins.top, 0) + 12, right: 16, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
        <X size={20} color={c.white} />
      </Pressable>
    </View>
  );
}
