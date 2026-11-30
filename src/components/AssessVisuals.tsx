import React from 'react';
import { PanResponder, Pressable, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { Moon, Sun } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';

// The visual inputs of the assessment: a ruler to drag, a body to tap, body outlines, a sleep ring and a water glass.

// A ruler you drag sideways: the number in the middle follows the tick under the pointer.
const TICK = 12;
export function Ruler({ value, onChange, min, max, step = 1, unit, decimals = 0 }: { value: number; onChange: (v: number) => void; min: number; max: number; step?: number; unit: string; decimals?: number }) {
  const [w, setW] = React.useState(0);
  const start = React.useRef(value);
  const live = React.useRef({ value, onChange, min, max, step });
  live.current = { value, onChange, min, max, step };
  const pan = React.useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => { start.current = live.current.value; },
      onPanResponderMove: (_e, g) => {
        const { min: lo, max: hi, step: st, onChange: set, value: cur } = live.current;
        const v = Math.min(hi, Math.max(lo, Math.round((start.current - (g.dx / TICK) * st) / st) * st));
        const r = Math.round(v * 100) / 100;
        if (r !== cur) set(r);
      },
    }),
  ).current;
  const center = (value - min) / step;
  const half = w / TICK / 2 + 2;
  const from = Math.max(0, Math.floor(center - half));
  const to = Math.min(Math.round((max - min) / step), Math.ceil(center + half));
  const ticks: number[] = [];
  for (let k = from; k <= to; k++) ticks.push(k);
  return (
    <View style={{ borderRadius: 24, backgroundColor: c.card, paddingTop: 18, paddingBottom: 14, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 6 }}>
        <Text style={{ fontFamily: font.geist500, fontSize: 52, lineHeight: 60, letterSpacing: -2, color: c.ink }}>{decimals ? value.toFixed(decimals) : String(value)}</Text>
        <Text style={{ fontFamily: font.geist500, fontSize: 18, color: c.muted }}>{unit}</Text>
      </View>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={unit}
        accessibilityValue={{ text: String(value) + ' ' + unit }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => onChange(Math.min(max, Math.max(min, Math.round((value + (e.nativeEvent.actionName === 'increment' ? step : -step)) * 100) / 100)))}
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        {...pan.panHandlers}
        style={{ height: 76, marginTop: 6, cursor: 'grab' } as never}
      >
        {w > 0
          ? ticks.map((k) => {
              const x = w / 2 + (k - center) * TICK;
              const major = k % 10 === 0;
              const mid = k % 5 === 0;
              return (
                <View key={k} pointerEvents="none" style={{ position: 'absolute', left: x - 1, top: 0, width: 2, alignItems: 'center' }}>
                  <View style={{ width: 2, height: major ? 40 : mid ? 28 : 18, borderRadius: 1, backgroundColor: major ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.28)' }} />
                  {major ? <Text style={{ position: 'absolute', top: 46, width: 60, left: -29, textAlign: 'center', fontFamily: font.geist500, fontSize: 12, color: c.muted }}>{Math.round((min + k * step) * 10) / 10}</Text> : null}
                </View>
              );
            })
          : null}
        <View pointerEvents="none" style={{ position: 'absolute', left: w / 2 - 2, top: -4, width: 4, height: 52, borderRadius: 2, backgroundColor: c.accent }} />
      </View>
    </View>
  );
}

// The body, front on, with a dot at each place that is measured. Tap a dot to pick it.
const SPOTS: Record<string, { x: number; y: number }> = { Chest: { x: 70, y: 74 }, Waist: { x: 70, y: 104 }, Hip: { x: 70, y: 130 }, Arms: { x: 20, y: 96 }, Thighs: { x: 54, y: 168 } };
export function BodyFigure({ picked, values, onPick }: { picked: string; values: Record<string, number>; onPick: (k: string) => void }) {
  const fill = 'rgba(255,255,255,0.08)';
  const stroke = 'rgba(255,255,255,0.22)';
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <View style={{ width: 180, height: 252 }}>
        <Svg width={180} height={252} viewBox="0 0 140 196">
          <Circle cx={70} cy={20} r={17} fill={fill} stroke={stroke} strokeWidth={1.5} />
          <Rect x={63} y={36} width={14} height={12} rx={5} fill={fill} stroke={stroke} strokeWidth={1.5} />
          <Rect x={36} y={48} width={68} height={100} rx={26} fill={fill} stroke={stroke} strokeWidth={1.5} />
          <Rect x={10} y={54} width={20} height={96} rx={10} fill={fill} stroke={stroke} strokeWidth={1.5} />
          <Rect x={110} y={54} width={20} height={96} rx={10} fill={fill} stroke={stroke} strokeWidth={1.5} />
          <Rect x={40} y={146} width={28} height={46} rx={13} fill={fill} stroke={stroke} strokeWidth={1.5} />
          <Rect x={72} y={146} width={28} height={46} rx={13} fill={fill} stroke={stroke} strokeWidth={1.5} />
        </Svg>
        {Object.entries(SPOTS).map(([k, p]) => {
          const on = k === picked;
          const sc = 180 / 140;
          return (
            <Pressable key={k} accessibilityRole="button" accessibilityLabel={k} accessibilityState={{ selected: on }} onPress={() => onPick(k)} hitSlop={6} style={{ position: 'absolute', left: p.x * sc - 17, top: p.y * sc - 17, width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? 'rgba(76,130,247,0.3)' : 'transparent' }}>
              <View style={{ width: on ? 13 : 10, height: on ? 13 : 10, borderRadius: 7, backgroundColor: on ? c.accent : c.white, borderWidth: 1.5, borderColor: '#0E1116' }} />
            </Pressable>
          );
        })}
      </View>
      <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>{picked + ', ' + values[picked] + ' cm'}</Text>
    </View>
  );
}

// A body outline that gets fuller as the body fat goes up, drawn small for a row of choices.
export function FatFigure({ fat, on }: { fat: number; on: boolean }) {
  const t = Math.min(1, Math.max(0, (fat - 4) / 36));
  const tw = 30 + t * 40;
  const col = on ? '#0B0B4A' : 'rgba(255,255,255,0.55)';
  return (
    <Svg width={58} height={78} viewBox="0 0 80 108">
      <Circle cx={40} cy={14} r={11} fill={col} />
      <Rect x={(80 - tw) / 2} y={28} width={tw} height={46} rx={tw / 2.4} fill={col} />
      <Rect x={(80 - tw) / 2 - 10} y={30} width={9} height={40} rx={4.5} fill={col} />
      <Rect x={(80 + tw) / 2 + 1} y={30} width={9} height={40} rx={4.5} fill={col} />
      <Rect x={40 - tw / 2 + 2} y={70} width={tw / 2 - 3} height={34} rx={7} fill={col} />
      <Rect x={41} y={70} width={tw / 2 - 3} height={34} rx={7} fill={col} />
    </Svg>
  );
}

// The night as a ring: the filled part runs from bedtime to wake-up, with a moon and a sun at its ends.
export function SleepDial({ bed, wake }: { bed: number; wake: number }) {
  const S = 230;
  const R = 88;
  const mid = S / 2;
  const ang = (m: number) => (m / 1440) * Math.PI * 2 - Math.PI / 2;
  const pt = (m: number, r = R) => ({ x: mid + r * Math.cos(ang(m)), y: mid + r * Math.sin(ang(m)) });
  const a = pt(bed);
  const b = pt(wake);
  const dur = (wake - bed + 1440) % 1440;
  const d = 'M ' + a.x + ' ' + a.y + ' A ' + R + ' ' + R + ' 0 ' + (dur > 720 ? 1 : 0) + ' 1 ' + b.x + ' ' + b.y;
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: S, height: S }}>
        <Svg width={S} height={S}>
          <Circle cx={mid} cy={mid} r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={18} />
          {Array.from({ length: 48 }, (_, k) => {
            const q = pt(k * 30, R + 20);
            const q2 = pt(k * 30, R + (k % 4 === 0 ? 27 : 23));
            return <Line key={k} x1={q.x} y1={q.y} x2={q2.x} y2={q2.y} stroke="rgba(255,255,255,0.25)" strokeWidth={1.5} />;
          })}
          <Path d={d} fill="none" stroke={c.accent} strokeWidth={18} strokeLinecap="round" />
          <Circle cx={a.x} cy={a.y} r={13} fill="#1B1D74" stroke={c.white} strokeWidth={1.5} />
          <Circle cx={b.x} cy={b.y} r={13} fill="#E38164" stroke={c.white} strokeWidth={1.5} />
        </Svg>
        <View pointerEvents="none" style={{ position: 'absolute', left: a.x - 8, top: a.y - 8 }}><Moon size={16} color={c.white} /></View>
        <View pointerEvents="none" style={{ position: 'absolute', left: b.x - 8, top: b.y - 8 }}><Sun size={16} color={c.white} /></View>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: font.geist500, fontSize: 34, lineHeight: 40, letterSpacing: -1, color: c.ink }}>{Math.floor(dur / 60)}h {dur % 60}m</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 13, color: c.muted }}>of sleep</Text>
        </View>
      </View>
    </View>
  );
}

// A glass that fills with the water they drink in a day.
export function WaterGlass({ level }: { level: number }) {
  const lv = Math.min(1, Math.max(0.12, level));
  const top = 162 - 150 * lv;
  return (
    <Svg width={110} height={170} viewBox="0 0 110 170">
      <Path d="M18 10 H92 L84 160 Q83 166 77 166 H33 Q27 166 26 160 Z" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.35)" strokeWidth={2} />
      <Path d={'M' + (24 + (1 - lv) * 4) + ' ' + top + ' H' + (86 - (1 - lv) * 4) + ' L83 160 Q82 164 77 164 H33 Q28 164 27 160 Z'} fill="#3551C6" opacity={0.9} />
      <Path d={'M24 ' + top + ' Q39 ' + (top - 6) + ' 55 ' + top + ' T86 ' + top} fill="none" stroke="#6B95E3" strokeWidth={2.5} />
    </Svg>
  );
}
