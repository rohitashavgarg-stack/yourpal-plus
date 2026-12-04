import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

// The veg, egg or non-veg mark, drawn the same as in the member app: a rounded square with a dot (veg, egg) or a triangle (non-veg), the same colours.
export type FoodMarkType = 'veg' | 'egg' | 'non';
const MARK: Record<FoodMarkType, { col: string; d: string; label: string }> = {
  veg: { col: '#1E9E5A', d: 'M6 3.4a2.6 2.6 0 1 1 0 5.2a2.6 2.6 0 1 1 0-5.2z', label: 'Veg' },
  egg: { col: '#E0A526', d: 'M6 3.4a2.6 2.6 0 1 1 0 5.2a2.6 2.6 0 1 1 0-5.2z', label: 'Egg' },
  non: { col: '#A0522D', d: 'M6 3l3 5H3z', label: 'Non-veg' },
};

export function FoodMark({ type = 'veg', size = 13 }: { type?: FoodMarkType; size?: number }) {
  const m = MARK[type];
  return (
    <Svg width={size} height={size} viewBox="0 0 12 12" accessibilityLabel={m.label}>
      <Rect x={0.75} y={0.75} width={10.5} height={10.5} rx={2} fill="none" stroke={m.col} strokeWidth={1.5} />
      <Path d={m.d} fill={m.col} />
    </Svg>
  );
}
