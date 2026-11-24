import React, { useId } from 'react';
import Svg, { ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

// The AI sparkle drawn as a small 3D object: a four point star split into a lit and a shaded half, a bright rim,
// a specular spot, two small companion stars and a soft pink shadow under it. No container behind it.
const STAR = 'M32 3 C35 22 42 29 61 32 C42 35 35 42 32 61 C29 42 22 35 3 32 C22 29 29 22 32 3 Z';

export function Sparkle3D({ size = 56 }: { size?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const lit = 'lit' + uid;
  const dark = 'dark' + uid;
  const clip = 'clip' + uid;
  const shadow = 'shadow' + uid;
  const small = 'small' + uid;
  return (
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
        <LinearGradient id={small} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFD3EA" />
          <Stop offset="1" stopColor="#E8438F" />
        </LinearGradient>
        <RadialGradient id={shadow} cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0" stopColor="#FF4FA3" stopOpacity="0.55" />
          <Stop offset="1" stopColor="#FF4FA3" stopOpacity="0" />
        </RadialGradient>
        <ClipPath id={clip}>
          <Path d="M0 0 L72 0 L0 72 Z" />
        </ClipPath>
      </Defs>
      <Ellipse cx="34" cy="66" rx="24" ry="5" fill={`url(#${shadow})`} />
      <G transform="translate(4 2)">
        <Path d={STAR} fill={`url(#${dark})`} />
        <G clipPath={`url(#${clip})`}>
          <Path d={STAR} fill={`url(#${lit})`} />
        </G>
        <Path d={STAR} fill="none" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.2" strokeLinejoin="round" />
        <Path d="M32 9 C33.5 20 37 25 47 28" fill="none" stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="1.6" strokeLinecap="round" />
      </G>
      <G transform="translate(48 6) scale(0.3)">
        <Path d={STAR} fill={`url(#${small})`} />
        <Path d={STAR} fill="none" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="3" />
      </G>
      <G transform="translate(2 46) scale(0.22)">
        <Path d={STAR} fill={`url(#${small})`} />
        <Path d={STAR} fill="none" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="4" />
      </G>
    </Svg>
  );
}
