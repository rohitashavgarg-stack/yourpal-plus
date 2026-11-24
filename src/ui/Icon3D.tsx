import React, { useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

// Small 3D icons for the Dashboard tiles. Each one is drawn with an extruded dark copy under a lit gradient face,
// a bright rim and a soft shadow, so it reads as a solid object. No lucide line icons here.
export type Icon3DKind = 'chat' | 'bars' | 'swap' | 'dumbbell';

const RAMP: Record<Icon3DKind, { light: string; mid: string; dark: string; deep: string }> = {
  chat: { light: '#BCD3FF', mid: '#5B8DF8', dark: '#2F5FD6', deep: '#1B3A94' },
  bars: { light: '#D9D1FF', mid: '#9B8CFF', dark: '#6A57E0', deep: '#3F2FA0' },
  swap: { light: '#C4E6FF', mid: '#58B0F7', dark: '#2A82D0', deep: '#175690' },
  dumbbell: { light: '#BFF5DF', mid: '#47D2A2', dark: '#1FA073', deep: '#0F6A4B' },
};

export function Icon3D({ kind, size = 44 }: { kind: Icon3DKind; size?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const g = 'g' + uid;
  const ramp = RAMP[kind];
  const face = `url(#${g})`;
  const rim = { stroke: '#FFFFFF', strokeOpacity: 0.55, strokeWidth: 1.2, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <LinearGradient id={g} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={ramp.light} />
          <Stop offset="0.45" stopColor={ramp.mid} />
          <Stop offset="1" stopColor={ramp.dark} />
        </LinearGradient>
      </Defs>
      <Ellipse cx="32" cy="60" rx="20" ry="3.5" fill={ramp.mid} opacity={0.28} />

      {kind === 'chat' ? (
        <G>
          <Path d="M8 14 Q8 6 16 6 H48 Q56 6 56 14 V34 Q56 42 48 42 H32 L18 56 V42 H16 Q8 42 8 34 Z" fill={ramp.deep} transform="translate(0 4)" />
          <Path d="M8 14 Q8 6 16 6 H48 Q56 6 56 14 V34 Q56 42 48 42 H32 L18 56 V42 H16 Q8 42 8 34 Z" fill={face} {...rim} />
          <Circle cx="22" cy="24" r="3.2" fill="#FFFFFF" />
          <Circle cx="32" cy="24" r="3.2" fill="#FFFFFF" />
          <Circle cx="42" cy="24" r="3.2" fill="#FFFFFF" />
          <Path d="M14 12 Q16 9 20 9" fill="none" stroke="#FFFFFF" strokeOpacity={0.8} strokeWidth={1.8} strokeLinecap="round" />
        </G>
      ) : null}

      {kind === 'bars' ? (
        <G>
          {[
            { x: 8, y: 34, h: 20 },
            { x: 25, y: 20, h: 34 },
            { x: 42, y: 8, h: 46 },
          ].map((b) => (
            <G key={b.x}>
              <Path d={`M${b.x + 14} ${b.y + 4} L${b.x + 19} ${b.y} V${b.y + b.h - 4} L${b.x + 14} ${b.y + b.h} Z`} fill={ramp.deep} />
              <Path d={`M${b.x} ${b.y + 4} L${b.x + 5} ${b.y} H${b.x + 19} L${b.x + 14} ${b.y + 4} Z`} fill={ramp.light} />
              <Rect x={b.x} y={b.y + 4} width={14} height={b.h - 4} rx={2} fill={face} stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={1} />
            </G>
          ))}
        </G>
      ) : null}

      {kind === 'swap' ? (
        <G>
          <Path d="M8 16 H38 V9 L56 22 L38 35 V28 H8 Z" fill={ramp.deep} transform="translate(0 4)" />
          <Path d="M8 16 H38 V9 L56 22 L38 35 V28 H8 Z" fill={face} {...rim} />
          <Path d="M56 40 H26 V33 L8 46 L26 59 V52 H56 Z" fill={ramp.deep} transform="translate(0 0)" opacity={0} />
          <Path d="M56 38 H26 V31 L8 44 L26 57 V50 H56 Z" fill={ramp.deep} transform="translate(0 4)" />
          <Path d="M56 38 H26 V31 L8 44 L26 57 V50 H56 Z" fill={face} {...rim} />
        </G>
      ) : null}

      {kind === 'dumbbell' ? (
        <G>
          {[
            { x: 2, y: 24, w: 7, h: 16 },
            { x: 9, y: 16, w: 9, h: 32 },
            { x: 46, y: 16, w: 9, h: 32 },
            { x: 55, y: 24, w: 7, h: 16 },
            { x: 18, y: 28, w: 28, h: 8 },
          ].map((p, i) => (
            <G key={i}>
              <Rect x={p.x} y={p.y + 4} width={p.w} height={p.h} rx={3} fill={ramp.deep} />
              <Rect x={p.x} y={p.y} width={p.w} height={p.h} rx={3} fill={face} stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={1} />
            </G>
          ))}
        </G>
      ) : null}
    </Svg>
  );
}
