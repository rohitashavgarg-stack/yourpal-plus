import React, { useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient as SvgGrad, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { c } from '@/theme/tokens';

// The picture behind the Plans tab. It sits in the page background, not in the header, and it is different for each tab so the two pages read apart:
// workout plans get a technical blue drawing (a grid, a huge weight plate and a barbell), diet plans an organic green and orange one (soft blobs, a plate, leaves and fruit).
const W = '#FFFFFF';
const BLUE = '#4C82F7';
const GREEN = '#3CCB9A';
const ORANGE = '#FF9A4D';

function workout() {
  const o: React.ReactNode[] = [];
  for (let x = 0; x <= 400; x += 24) o.push(<Path key={'gx' + x} d={'M' + x + ' 0 V560'} stroke={BLUE} strokeOpacity={0.13} strokeWidth={1} />);
  for (let y = 0; y <= 560; y += 24) o.push(<Path key={'gy' + y} d={'M0 ' + y + ' H400'} stroke={BLUE} strokeOpacity={0.13} strokeWidth={1} />);
  // a huge weight plate at the top right, with its tick marks
  [150, 118, 86, 30].forEach((r, i) => o.push(<Circle key={'pl' + i} cx={340} cy={130} r={r} fill={i === 3 ? BLUE : 'none'} fillOpacity={0.18} stroke={BLUE} strokeOpacity={0.3 + i * 0.05} strokeWidth={i === 1 ? 14 : 1.2} />));
  for (let a = 0; a < 360; a += 30) {
    const rad = (a * Math.PI) / 180;
    o.push(<Path key={'t' + a} d={'M' + (340 + Math.cos(rad) * 92) + ' ' + (130 + Math.sin(rad) * 92) + ' L' + (340 + Math.cos(rad) * 112) + ' ' + (130 + Math.sin(rad) * 112)} stroke={W} strokeOpacity={0.26} strokeWidth={1.2} />);
  }
  // a barbell across the page, tilted, with two plates on each end
  o.push(
    <G key="bb" transform="rotate(-18 120 330)">
      <Path d="M-60 330 H300" stroke={W} strokeOpacity={0.36} strokeWidth={5} strokeLinecap="round" />
      {[[-30, 70], [-14, 54], [250, 70], [234, 54]].map(([x, h], i) => <Rect key={i} x={x} y={330 - h / 2} width={10} height={h} rx={3} fill={BLUE} fillOpacity={0.26} stroke={BLUE} strokeOpacity={0.5} strokeWidth={1} />)}
    </G>,
  );
  // dumbbells in the bottom left
  [0, 1].forEach((i) => o.push(
    <G key={'db' + i} transform={'translate(' + (30 + i * 70) + ' ' + (450 + i * 20) + ') rotate(-24)'}>
      <Rect x={0} y={7} width={44} height={5} rx={2.5} fill={W} fillOpacity={0.26} />
      <Rect x={-4} y={0} width={10} height={19} rx={3} fill={BLUE} fillOpacity={0.26} stroke={BLUE} strokeOpacity={0.5} strokeWidth={1} />
      <Rect x={38} y={0} width={10} height={19} rx={3} fill={BLUE} fillOpacity={0.26} stroke={BLUE} strokeOpacity={0.5} strokeWidth={1} />
    </G>,
  ));
  return o;
}

function diet() {
  const o: React.ReactNode[] = [];
  // soft colour blobs
  o.push(<Circle key="b1" cx={70} cy={100} r={150} fill={GREEN} fillOpacity={0.17} />);
  o.push(<Circle key="b2" cx={350} cy={250} r={120} fill={ORANGE} fillOpacity={0.15} />);
  o.push(<Circle key="b3" cx={200} cy={420} r={110} fill={GREEN} fillOpacity={0.11} />);
  // a plate with a fork and a knife
  [104, 76, 50].forEach((r, i) => o.push(<Circle key={'pl' + i} cx={300} cy={110} r={r} fill={i === 2 ? W : 'none'} fillOpacity={0.05} stroke={W} strokeOpacity={0.28 - i * 0.04} strokeWidth={i === 0 ? 1.5 : 1} />));
  o.push(<Path key="fk" d="M170 40 V190 M160 40 V100 M180 40 V100" stroke={W} strokeOpacity={0.3} strokeWidth={4} strokeLinecap="round" fill="none" />);
  o.push(<Path key="kn" d="M424 40 V190 M424 40 q16 22 0 64" stroke={W} strokeOpacity={0.3} strokeWidth={4} strokeLinecap="round" fill="none" />);
  // leaves
  [[40, 260, -30], [78, 300, 20], [30, 330, 60], [350, 400, 200], [310, 440, 160]].forEach(([x, y, r], i) => o.push(
    <Path key={'lf' + i} transform={'translate(' + x + ' ' + y + ') rotate(' + r + ')'} d="M0 0 C18 -22 46 -22 56 0 C46 22 18 22 0 0 Z" fill={GREEN} fillOpacity={0.26} stroke={GREEN} strokeOpacity={0.5} strokeWidth={1} />,
  ));
  // fruit: an apple and an orange as outlines
  o.push(<Circle key="ap" cx={90} cy={470} r={34} fill={ORANGE} fillOpacity={0.22} stroke={ORANGE} strokeOpacity={0.5} strokeWidth={1.2} />);
  o.push(<Path key="al" d="M90 436 q14 -16 24 -6 q-14 12 -24 6" fill={GREEN} fillOpacity={0.3} stroke={GREEN} strokeOpacity={0.4} strokeWidth={1} />);
  o.push(<Circle key="or" cx={300} cy={330} r={22} fill={ORANGE} fillOpacity={0.22} stroke={ORANGE} strokeOpacity={0.5} strokeWidth={1.2} />);
  // seeds
  for (let i = 0; i < 18; i++) o.push(<Circle key={'sd' + i} cx={(i * 97) % 400} cy={(i * 61) % 520} r={2} fill={W} fillOpacity={0.12} />);
  return o;
}

export function PlansBackdrop({ kind }: { kind: 'workout' | 'diet' }) {
  const id = 'pk' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const [w, setW] = React.useState(0);
  const H = 560;
  const s = w / 400;
  return (
    <View pointerEvents="none" onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: H * (s || 1) }}>
      {w > 0 ? (
        <Svg width={w} height={H * s} viewBox={'0 0 400 ' + H}>
          <Defs>
            <SvgGrad id={id + 'f'} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={c.bg} stopOpacity="0" />
              <Stop offset="0.5" stopColor={c.bg} stopOpacity="0.2" />
              <Stop offset="1" stopColor={c.bg} stopOpacity="1" />
            </SvgGrad>
            <RadialGradient id={id + 'g'} cx="0.5" cy="0.5" rx="0.5" ry="0.5">
              <Stop offset="0" stopColor={kind === 'diet' ? GREEN : BLUE} stopOpacity="0.28" />
              <Stop offset="1" stopColor={kind === 'diet' ? GREEN : BLUE} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx={kind === 'diet' ? 60 : 340} cy={110} r={230} fill={'url(#' + id + 'g)'} />
          <G>{kind === 'diet' ? diet() : workout()}</G>
          <Rect x="0" y="0" width="400" height={H} fill={'url(#' + id + 'f)'} />
        </Svg>
      ) : null}
    </View>
  );
}
