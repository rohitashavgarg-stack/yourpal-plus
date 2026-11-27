import React, { useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Line, Path, RadialGradient, Stop } from 'react-native-svg';

// A clean front view of a body for the body composition page: one smooth shape in a soft blue gradient, no texture, with three thin
// measurement lines (chest, waist, hips). It replaces a realistic muscle drawing whose fibre lines looked like scars.
export function BodyFigure({ width = 110, height = 280 }: { width?: number; height?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const fill = 'url(#bf' + id + ')';
  // one arm and one leg are drawn, then mirrored round the middle (x = 55)
  const arm = 'M27 60 C17 62 13 74 13 90 L10 134 C10 140 19 140 20 134 L25 96 C27 84 31 74 32 64 Z';
  const leg = 'M45 146 L55 146 L54 206 L52 262 C52 270 42 270 42 262 L42 206 Z';
  return (
    <Svg width={width} height={height} viewBox="0 0 110 280">
      <Defs>
        <LinearGradient id={'bf' + id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#8FB2FF" />
          <Stop offset="0.55" stopColor="#5B84E8" />
          <Stop offset="1" stopColor="#3A5FC0" />
        </LinearGradient>
        <RadialGradient id={'bg' + id} cx="0.5" cy="0.5" rx="0.5" ry="0.5">
          <Stop offset="0" stopColor="#4C82F7" stopOpacity="0.35" />
          <Stop offset="1" stopColor="#4C82F7" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Ellipse cx="55" cy="140" rx="54" ry="130" fill={'url(#bg' + id + ')'} />
      <Ellipse cx="55" cy="22" rx="14" ry="17" fill={fill} />
      <Path d="M49 36 H61 V50 H49 Z" fill={fill} />
      <Path d="M28 58 C28 50 40 47 55 47 C70 47 82 50 82 58 L78 120 C77 132 70 140 66 148 L44 148 C40 140 33 132 32 120 Z" fill={fill} />
      <Path d={arm} fill={fill} />
      <G transform="translate(110 0) scale(-1 1)">
        <Path d={arm} fill={fill} />
      </G>
      <Path d={leg} fill={fill} />
      <G transform="translate(110 0) scale(-1 1)">
        <Path d={leg} fill={fill} />
      </G>
      {[[68, 'chest'], [112, 'waist'], [146, 'hips']].map(([y, k]) => (
        <G key={k as string}>
          <Line x1="22" y1={y as number} x2="88" y2={y as number} stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={1} strokeDasharray="3 3" />
          <Circle cx="22" cy={y as number} r="2.4" fill="#FFFFFF" />
          <Circle cx="88" cy={y as number} r="2.4" fill="#FFFFFF" />
        </G>
      ))}
    </Svg>
  );
}
