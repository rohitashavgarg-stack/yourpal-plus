import React, { useEffect, useId } from 'react';
import { Image, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

// The AI sparkle drawn as a small 3D object: a four point star split into a lit and a shaded half, a bright rim,
// a specular spot, two small companion stars and a soft pink shadow under it. No container behind it.
// It moves a little: the star floats and tips side to side, the shadow breathes with it, and the two small stars twinkle at different times.
const STAR = 'M32 3 C35 22 42 29 61 32 C42 35 35 42 32 61 C29 42 22 35 3 32 C22 29 29 22 32 3 Z';

function loop(a: number, b: number, ms: number, delay = 0) {
  return withDelay(delay, withRepeat(withSequence(withTiming(b, { duration: ms, easing: Easing.inOut(Easing.sin) }), withTiming(a, { duration: ms, easing: Easing.inOut(Easing.sin) })), -1));
}

function SmallStar({ id, left, top, s, delay }: { id: string; left: number; top: number; s: number; delay: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = loop(0, 1, 900, delay);
  }, [t, delay]);
  const st = useAnimatedStyle(() => ({ opacity: 0.35 + t.value * 0.65, transform: [{ scale: 0.7 + t.value * 0.5 }, { rotate: t.value * 45 + 'deg' }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left, top, width: s, height: s }, st]}>
      <Svg width={s} height={s} viewBox="0 0 64 64">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFD3EA" />
            <Stop offset="1" stopColor="#E8438F" />
          </LinearGradient>
        </Defs>
        <Path d={STAR} fill={`url(#${id})`} />
        <Path d={STAR} fill="none" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="3" />
      </Svg>
    </Animated.View>
  );
}

const ART = {
  workout: require('../../assets/illustrations/ai-workout.png'),
  diet: require('../../assets/illustrations/ai-diet.png'),
};

/** `kind` swaps the star for its illustration: a white dumbbell with the star for a workout plan, a white plate with the star for a diet plan. Without it this is the animated star. */
export function Sparkle3D({ size = 56, kind }: { size?: number; kind?: 'workout' | 'diet' }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const lit = 'lit' + uid;
  const dark = 'dark' + uid;
  const clip = 'clip' + uid;
  const shadow = 'shadow' + uid;
  const small = 'small' + uid;
  const k = size / 72;
  const art = kind ? ART[kind] : null;
  const f = useSharedValue(0);
  useEffect(() => {
    f.value = loop(0, 1, 1800);
  }, [f]);
  const star = useAnimatedStyle(() => ({ transform: [{ translateY: -f.value * 4 * k }, { rotate: (f.value - 0.5) * 10 + 'deg' }, { scale: 1 + f.value * 0.05 }] }));
  const glow = useAnimatedStyle(() => ({ opacity: 1 - f.value * 0.45, transform: [{ scaleX: 1 - f.value * 0.2 }] }));
  if (art) return <Image source={art} accessibilityIgnoresInvertColors style={{ width: size, height: size }} resizeMode="contain" />;
  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, glow]}>
        <Svg width={size} height={size} viewBox="0 0 72 72">
          <Defs>
            <RadialGradient id={shadow} cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0" stopColor="#FF4FA3" stopOpacity="0.55" />
              <Stop offset="1" stopColor="#FF4FA3" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Ellipse cx="34" cy="66" rx="24" ry="5" fill={`url(#${shadow})`} />
        </Svg>
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, star]}>
        <Svg width={size} height={size} viewBox="0 0 72 72">
          <Defs>
            <LinearGradient id={lit} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FFE4F2" />
              <Stop offset="0.5" stopColor="#FF9AD0" />
              <Stop offset="1" stopColor="#FF5FB0" />
            </LinearGradient>
            <LinearGradient id={dark} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#F0489E" />
              <Stop offset="1" stopColor="#B0125F" />
            </LinearGradient>
            <ClipPath id={clip}>
              <Path d="M0 0 L72 0 L0 72 Z" />
            </ClipPath>
          </Defs>
          <G transform="translate(4 2)">
            <Path d={STAR} fill={`url(#${dark})`} />
            <G clipPath={`url(#${clip})`}>
              <Path d={STAR} fill={`url(#${lit})`} />
            </G>
            <Path d={STAR} fill="none" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.2" strokeLinejoin="round" />
            <Path d="M32 9 C33.5 20 37 25 47 28" fill="none" stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="1.6" strokeLinecap="round" />
          </G>
        </Svg>
      </Animated.View>
      <SmallStar id={small + 'a'} left={48 * k} top={6 * k} s={19 * k} delay={0} />
      <SmallStar id={small + 'b'} left={2 * k} top={46 * k} s={14 * k} delay={500} />
    </View>
  );
}
