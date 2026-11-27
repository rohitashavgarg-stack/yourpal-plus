import React, { useId } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient as SvgGrad, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { c, font } from '@/theme/tokens';

// The picture at the top of the Plans tab, merged with the header like the one on the Dashboard. It changes with the tab:
// weights for workout plans (a barbell, plates, dumbbells, a kettlebell, a bench) and a laid table for diet plans (a plate, a bowl, a glass, fruit).
const W = '#FFFFFF';
const BLUE = '#4C82F7';
const GREEN = '#3CCB9A';
const ORANGE = '#FF9A4D';

function workoutScene(y0: number) {
  const o: React.ReactNode[] = [];
  const line = { stroke: W, strokeOpacity: 0.3, strokeWidth: 1 };
  // plates seen from above, as a stack on the left
  [28, 21, 14].forEach((r, i) => o.push(<Circle key={'ps' + i} cx={58} cy={y0 + 78} r={r} fill={BLUE} fillOpacity={0.08 + i * 0.05} stroke={BLUE} strokeOpacity={0.5} strokeWidth={1} />));
  o.push(<Circle key="psh" cx={58} cy={y0 + 78} r={4} fill="none" {...line} />);
  // the barbell with loaded plates and collars
  o.push(<Path key="bar" d={'M112 ' + (y0 + 64) + ' H292'} stroke={W} strokeOpacity={0.8} strokeWidth={3} strokeLinecap="round" />);
  [[124, 30], [133, 22], [142, 15]].forEach(([x, h], i) => {
    o.push(<Rect key={'pl' + i} x={x} y={y0 + 64 - h} width={6} height={h * 2} rx={2} fill={BLUE} fillOpacity={0.55 - i * 0.08} stroke={BLUE} strokeOpacity={0.95} strokeWidth={0.8} />);
    o.push(<Rect key={'pr' + i} x={398 - x} y={y0 + 64 - h} width={6} height={h * 2} rx={2} fill={BLUE} fillOpacity={0.55 - i * 0.08} stroke={BLUE} strokeOpacity={0.95} strokeWidth={0.8} />);
  });
  // a bench under it
  o.push(<Rect key="bn" x={170} y={y0 + 96} width={90} height={22} rx={7} fill={W} fillOpacity={0.07} {...line} />);
  o.push(<Rect key="bp" x={178} y={y0 + 100} width={74} height={14} rx={4} fill="none" stroke={W} strokeOpacity={0.16} strokeWidth={1} />);
  // dumbbells in two rows on the right
  [0, 1, 2, 3].forEach((i) => [0, 1].forEach((j) => {
    const x = 310 + i * 20, y = y0 + 22 + j * 26;
    o.push(<Rect key={'dh' + i + j} x={x + 3} y={y + 5} width={10} height={3} rx={1.5} fill={W} fillOpacity={0.45} />);
    o.push(<Rect key={'da' + i + j} x={x} y={y} width={4} height={13} rx={1.5} fill={(i + j) % 2 ? BLUE : W} fillOpacity={(i + j) % 2 ? 0.55 : 0.25} stroke={(i + j) % 2 ? BLUE : W} strokeOpacity={0.6} strokeWidth={0.8} />);
    o.push(<Rect key={'db' + i + j} x={x + 12} y={y} width={4} height={13} rx={1.5} fill={(i + j) % 2 ? BLUE : W} fillOpacity={(i + j) % 2 ? 0.55 : 0.25} stroke={(i + j) % 2 ? BLUE : W} strokeOpacity={0.6} strokeWidth={0.8} />);
  }));
  // a kettlebell: a ball with a handle
  o.push(<Circle key="kb" cx={340} cy={y0 + 104} r={14} fill={W} fillOpacity={0.1} {...line} />);
  o.push(<Path key="kh" d={'M331 ' + (y0 + 95) + ' q9 -18 18 0'} fill="none" stroke={W} strokeOpacity={0.4} strokeWidth={2} strokeLinecap="round" />);
  o.push(<Circle key="ki" cx={340} cy={y0 + 104} r={5} fill="none" stroke={W} strokeOpacity={0.25} strokeWidth={1} />);
  return o;
}

function dietScene(y0: number) {
  const o: React.ReactNode[] = [];
  const line = { stroke: W, strokeOpacity: 0.3, strokeWidth: 1 };
  // a plate with food: rice, greens and a piece of protein; a fork on one side and a knife on the other
  o.push(<Circle key="pl" cx={108} cy={y0 + 76} r={46} fill={W} fillOpacity={0.05} {...line} />);
  o.push(<Circle key="pl2" cx={108} cy={y0 + 76} r={34} fill="none" stroke={W} strokeOpacity={0.16} strokeWidth={1} />);
  o.push(<Circle key="rice" cx={96} cy={y0 + 70} r={13} fill={W} fillOpacity={0.22} stroke={W} strokeOpacity={0.4} strokeWidth={1} />);
  [[118, 62], [124, 72], [116, 80], [128, 82]].forEach(([x, y], i) => o.push(<Circle key={'gr' + i} cx={x} cy={y0 + y} r={6} fill={GREEN} fillOpacity={0.55} stroke={GREEN} strokeOpacity={0.9} strokeWidth={0.8} />));
  o.push(<Rect key="pr" x={90} y={y0 + 82} width={26} height={14} rx={7} fill={ORANGE} fillOpacity={0.4} stroke={ORANGE} strokeOpacity={0.8} strokeWidth={0.8} />);
  o.push(<Path key="fork" d={'M46 ' + (y0 + 40) + ' V' + (y0 + 112) + ' M41 ' + (y0 + 40) + ' V' + (y0 + 62) + ' M51 ' + (y0 + 40) + ' V' + (y0 + 62)} stroke={W} strokeOpacity={0.5} strokeWidth={2} strokeLinecap="round" fill="none" />);
  o.push(<Path key="knife" d={'M170 ' + (y0 + 40) + ' V' + (y0 + 112) + ' M170 ' + (y0 + 40) + ' q8 10 0 28'} stroke={W} strokeOpacity={0.5} strokeWidth={2} strokeLinecap="round" fill="none" />);
  // a bowl of salad
  o.push(<Circle key="bw" cx={250} cy={y0 + 70} r={34} fill={GREEN} fillOpacity={0.1} stroke={GREEN} strokeOpacity={0.55} strokeWidth={1} />);
  o.push(<Circle key="bw2" cx={250} cy={y0 + 70} r={25} fill="none" stroke={W} strokeOpacity={0.15} strokeWidth={1} />);
  [[240, 62, GREEN], [256, 60, ORANGE], [246, 76, ORANGE], [260, 74, GREEN], [250, 68, W]].forEach(([x, y, col], i) => o.push(<Circle key={'sd' + i} cx={x as number} cy={y0 + (y as number)} r={5.5} fill={col as string} fillOpacity={0.5} stroke={col as string} strokeOpacity={0.9} strokeWidth={0.8} />));
  // a glass of water
  o.push(<Rect key="gl" x={314} y={y0 + 40} width={28} height={64} rx={7} fill={W} fillOpacity={0.05} {...line} />);
  o.push(<Rect key="gw" x={317} y={y0 + 62} width={22} height={39} rx={5} fill={BLUE} fillOpacity={0.3} />);
  // fruit: an apple with a leaf and an orange
  o.push(<Circle key="ap" cx={366} cy={y0 + 96} r={16} fill={ORANGE} fillOpacity={0.22} stroke={ORANGE} strokeOpacity={0.7} strokeWidth={1} />);
  o.push(<Path key="lf" d={'M366 ' + (y0 + 81) + ' q8 -8 12 -2 q-8 6 -12 2'} fill={GREEN} fillOpacity={0.6} stroke={GREEN} strokeOpacity={0.9} strokeWidth={0.8} />);
  o.push(<Circle key="or" cx={360} cy={y0 + 52} r={11} fill={ORANGE} fillOpacity={0.3} stroke={ORANGE} strokeOpacity={0.8} strokeWidth={1} />);
  return o;
}

export function PlansBanner({ kind, bleed }: { kind: 'workout' | 'diet'; bleed: number }) {
  const id = 'pb' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const [w, setW] = React.useState(0);
  const h = bleed + 150;
  const tag = kind === 'diet' ? 'Diet plans' : 'Workout plans';
  const line = kind === 'diet' ? 'Meals, calories and macros, day by day' : 'Strength, cardio and mobility, day by day';
  const tint = kind === 'diet' ? 'rgba(60,203,154,0.9)' : 'rgba(76,130,247,0.9)';
  const s = w / 400;
  const vh = w ? h / s : 0;
  const y0 = w ? bleed / s - 52 : 0;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ marginHorizontal: -16, marginTop: -bleed, height: h, paddingTop: bleed, paddingBottom: 12, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' }}>
      {w > 0 ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0 }}>
          <Svg width={w} height={h} viewBox={'0 0 400 ' + vh}>
            <Defs>
              <SvgGrad id={id + 'f'} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={c.bg} stopOpacity="0.96" />
                <Stop offset={Math.min(0.6, (bleed * 0.85) / h)} stopColor={c.bg} stopOpacity="0.9" />
                <Stop offset={Math.min(0.85, (bleed + 30) / h)} stopColor={c.bg} stopOpacity="0.15" />
                <Stop offset="0.8" stopColor={c.bg} stopOpacity="0.1" />
                <Stop offset="1" stopColor={c.bg} stopOpacity="1" />
              </SvgGrad>
              <SvgGrad id={id + 's'} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={c.bg} stopOpacity="1" />
                <Stop offset="0.14" stopColor={c.bg} stopOpacity="0" />
                <Stop offset="0.86" stopColor={c.bg} stopOpacity="0" />
                <Stop offset="1" stopColor={c.bg} stopOpacity="1" />
              </SvgGrad>
              <RadialGradient id={id + 'w'} cx="0.5" cy="0.5" rx="0.5" ry="0.5">
                <Stop offset="0" stopColor={c.bg} stopOpacity="0.78" />
                <Stop offset="1" stopColor={c.bg} stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <G>{kind === 'diet' ? dietScene(y0) : workoutScene(y0)}</G>
            <Rect x="0" y="0" width="400" height={vh} fill={'url(#' + id + 'f)'} />
            <Rect x="0" y="0" width="400" height={vh} fill={'url(#' + id + 's)'} />
            <Rect x="70" y={vh - 100} width="260" height="70" fill={'url(#' + id + 'w)'} />
          </Svg>
        </View>
      ) : null}
      <View style={{ alignItems: 'center', gap: 8 }}>
        <View style={{ height: 24, borderRadius: 12, paddingHorizontal: 12, backgroundColor: tint, justifyContent: 'center' }}>
          <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 16, color: c.white }}>{tag}</Text>
        </View>
        <Text style={{ fontFamily: font.geist500, fontSize: 16, lineHeight: 22, color: c.ink, textShadowColor: 'rgba(14,17,22,0.9)', textShadowRadius: 8 }}>{line}</Text>
      </View>
    </View>
  );
}
