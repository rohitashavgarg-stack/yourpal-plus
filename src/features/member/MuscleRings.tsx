import React, { useId } from 'react';
import Svg, { Defs, Path, Text as SvgText, TextPath } from 'react-native-svg';
import { c, font } from '@/theme/tokens';

export type MuscleGroup = { name: string; done: number; target: number };
const VB = 270, C = VB / 2, RINGS = [84, 60, 36], GAP = 28, STROKE = 14;
const pt = (r: number, a: number) => [C + r * Math.cos(a), C + r * Math.sin(a)];
const f = (n: number) => n.toFixed(1);

// The member app's muscle rings: one segment of each ring for every muscle group, filling from the inside out as sets get closer to the target, with the name curved around the outside.
export function MuscleRings({ groups, size = 260 }: { groups: MuscleGroup[]; size?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const n = groups.length;
  const label = groups.map((g) => g.name + ': ' + g.done + ' of ' + g.target + ' sets').join('. ');
  return (
    <Svg width={size} height={size} viewBox={'0 0 ' + VB + ' ' + VB} accessibilityLabel={'Muscles trained. ' + label}>
      <Defs>
        {groups.map((g, i) => {
          const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / n;
          const a1 = a0 + (2 * Math.PI) / n;
          const low = Math.sin((a0 + a1) / 2) > 0.1;
          const r = low ? 116 : 102;
          const p0 = pt(r, a0), p1 = pt(r, a1);
          const d = low ? 'M' + f(p1[0]) + ' ' + f(p1[1]) + ' A' + r + ' ' + r + ' 0 0 0 ' + f(p0[0]) + ' ' + f(p0[1]) : 'M' + f(p0[0]) + ' ' + f(p0[1]) + ' A' + r + ' ' + r + ' 0 0 1 ' + f(p1[0]) + ' ' + f(p1[1]);
          return <Path key={g.name} id={'mr' + uid + i} d={d} />;
        })}
      </Defs>
      {groups.map((g, i) => RINGS.map((r, k) => {
        const half = GAP / r / 2;
        const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / n + half;
        const a1 = -Math.PI / 2 + ((i + 1) * 2 * Math.PI) / n - half;
        const p0 = pt(r, a0), p1 = pt(r, a1);
        const on = (g.done / g.target) * 3 > RINGS.length - 1 - k;
        return <Path key={g.name + k} d={'M' + f(p0[0]) + ' ' + f(p0[1]) + ' A' + r + ' ' + r + ' 0 0 1 ' + f(p1[0]) + ' ' + f(p1[1])} fill="none" stroke={on ? c.accent : c.surface3} strokeWidth={STROKE} strokeLinecap="round" />;
      }))}
      {groups.map((g, i) => (
        <SvgText key={g.name} fill={c.muted} fontFamily={font.geist500} fontSize={11} letterSpacing={0.5} textAnchor="middle">
          <TextPath href={'#mr' + uid + i} startOffset="50%">{g.name}</TextPath>
        </SvgText>
      ))}
    </Svg>
  );
}
