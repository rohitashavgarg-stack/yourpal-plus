import React, { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { interpolate, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { X } from 'lucide-react-native';
import { c } from '@/theme/tokens';

// The pictures a member shared, as a page that opens over the app (a transparent page, so the screen behind stays visible).
// Both pictures sit side by side. Pull them down and they shrink and let the page behind show through; let go past a short pull and they go back.
export default function PhotoPage() {
  const { uris } = useLocalSearchParams<{ uris: string }>();
  const list = String(uris ?? '').split(',').filter(Boolean);
  // The size of this page (the phone, not the browser window).
  const [box, setBox] = useState({ width: 360, height: 700 });
  const { width, height } = box;
  const ins = useSafeAreaInsets();
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const sx = useSharedValue(0);
  const sy = useSharedValue(0);

  const close = () => router.back();
  const gap = 8;
  const pw = list.length > 1 ? (width - 32 - gap) / 2 : width - 32;

  const pan = Gesture.Pan()
    .minDistance(4)
    .onStart(() => { sx.value = tx.value; sy.value = ty.value; })
    .onUpdate((e) => { tx.value = sx.value + e.translationX * 0.6; ty.value = sy.value + e.translationY; })
    .onEnd((e) => {
      if (e.translationY > 110 || e.velocityY > 900) { ty.value = withTiming(height, { duration: 200 }, (done) => { if (done) runOnJS(close)(); }); return; }
      tx.value = withSpring(0); ty.value = withSpring(0);
    });

  // Zoom only lives in the pull: the pair shrinks the further it is pulled, and the scrim thins out so the page behind shows through.
  const pair = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: interpolate(Math.max(ty.value, 0), [0, height * 0.6], [1, 0.6], 'clamp') }] }));
  const scrim = useAnimatedStyle(() => ({ opacity: interpolate(Math.max(ty.value, 0), [0, height * 0.5], [0.94, 0], 'clamp') }));

  return (
    <View style={{ flex: 1 }} onLayout={(e) => setBox({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#000' }, scrim]} />
      <GestureDetector gesture={pan}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={[{ flexDirection: 'row', gap }, pair]}>
            {list.map((u, i) => (
              <Image key={i} source={{ uri: u }} accessibilityLabel={'Shared picture ' + (i + 1)} resizeMode="cover" {...({ draggable: false } as object)} style={{ width: pw, height: pw * 1.35, borderRadius: 20, backgroundColor: c.surface2 }} />
            ))}
          </Animated.View>
        </View>
      </GestureDetector>
      <Pressable accessibilityRole="button" accessibilityLabel="Close pictures" onPress={() => { ty.value = withTiming(height, { duration: 200 }, (done) => { if (done) runOnJS(close)(); }); }} style={{ position: 'absolute', top: Math.max(ins.top, 0) + 12, right: 16, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}>
        <X size={20} color={c.white} />
      </Pressable>
    </View>
  );
}
