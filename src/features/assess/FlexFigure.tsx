import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';
import { c } from '@/theme/tokens';

/**
 * The sit-and-reach test as a small animation. `level` is 0 (poor) to 4 (excellent): the figure eases from sitting almost upright, hands far from the toes,
 * to folding forward until the hands pass the toe line. It moves while the bar is dragged, so the trainer sees how that reach looks.
 */
const SKIN = '#F0BE9B';
const HAIR = '#2A2140';
const TOP = '#4C82F7';
const SHORTS = '#27348B';
const SHOE = '#F4F6FA';

export function FlexFigure({ level }: { level: number }) {
  const [p, setP] = useState(level / 4);
  const from = useRef(level / 4);
  const raf = useRef<ReturnType<typeof requestAnimationFrame> | null>(null);
  useEffect(() => {
    const target = level / 4;
    const start = from.current;
    const t0 = Date.now();
    const tick = () => {
      const k = Math.min(1, (Date.now() - t0) / 420);
      const e = 1 - Math.pow(1 - k, 3);
      const v = start + (target - start) * e;
      from.current = v;
      setP(v);
      if (k < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => { if (raf.current != null) cancelAnimationFrame(raf.current); };
  }, [level]);

  const W = 330;
  const ground = 132;
  const hip = { x: 70, y: ground - 11 };
  const toe = 226; // the toe line, at the front of the box
  const deg = 8 + p * 78; // how far the back leans forward
  const th = (deg * Math.PI) / 180;
  const L = 64; // back
  const sh = { x: hip.x + L * Math.sin(th), y: hip.y - L * Math.cos(th) };
  const neck = { x: hip.x + (L + 8) * Math.sin(th), y: hip.y - (L + 8) * Math.cos(th) };
  const head = { x: hip.x + (L + 24) * Math.sin(th + 0.05), y: hip.y - (L + 24) * Math.cos(th + 0.05) };
  const al = ((90 + Math.max(0, deg - 46) * 0.45) * Math.PI) / 180; // the arms point at the toes
  const hand = { x: sh.x + 62 * Math.sin(al), y: sh.y - 62 * Math.cos(al) };
  const knee = { x: hip.x + 70, y: hip.y };
  const ankle = { x: toe - 6, y: hip.y };
  const past = Math.max(0, hand.x - toe);
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ alignItems: 'center' }}>
      <Svg width={W} height={164} viewBox={'0 0 ' + W + ' 164'}>
        {/* the floor, with a few marks past the toe line to show the reach */}
        <Line x1={10} y1={ground} x2={W - 10} y2={ground} stroke="rgba(255,255,255,0.16)" strokeWidth={2} strokeLinecap="round" />
        {[0, 1, 2, 3, 4, 5].map((k) => <Line key={k} x1={toe + 36 + k * 11} y1={ground} x2={toe + 36 + k * 11} y2={ground + (k % 5 === 0 ? 9 : 5)} stroke="rgba(255,255,255,0.3)" strokeWidth={1.5} />)}
        <Ellipse cx={(hip.x + toe) / 2} cy={ground + 1} rx={(toe - hip.x) / 2 + 10} ry={3.5} fill="rgba(0,0,0,0.25)" />
        {/* the box and its toe line */}
        <Rect x={toe} y={ground - 40} width={36} height={40} rx={6} fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.35)" strokeWidth={1.5} />
        <Line x1={toe} y1={ground - 52} x2={toe} y2={ground} stroke={c.accent} strokeWidth={2} strokeDasharray="4 3" />
        {/* legs: shorts to the knee, bare shin, a shoe against the box */}
        <Line x1={hip.x} y1={hip.y} x2={knee.x} y2={knee.y} stroke={SHORTS} strokeWidth={21} strokeLinecap="round" />
        <Line x1={knee.x} y1={knee.y} x2={ankle.x} y2={ankle.y} stroke={SKIN} strokeWidth={13} strokeLinecap="round" />
        <Path d={'M ' + (ankle.x - 8) + ' ' + (ankle.y - 9) + ' h 9 a 6 6 0 0 1 6 6 v 11 h -17 z'} fill={SHOE} />
        {/* back, with the head and hair */}
        <Line x1={hip.x} y1={hip.y} x2={sh.x} y2={sh.y} stroke={TOP} strokeWidth={26} strokeLinecap="round" />
        <Line x1={sh.x} y1={sh.y} x2={neck.x} y2={neck.y} stroke={SKIN} strokeWidth={9} strokeLinecap="round" />
        <Circle cx={head.x - 1.5} cy={head.y - 1.5} r={13} fill={HAIR} />
        <Circle cx={head.x} cy={head.y} r={11.5} fill={SKIN} />
        {/* arm: a sleeve at the shoulder, the arm, the hand */}
        <Line x1={sh.x} y1={sh.y} x2={hand.x} y2={hand.y} stroke={SKIN} strokeWidth={9} strokeLinecap="round" />
        <Circle cx={sh.x} cy={sh.y} r={8.5} fill={TOP} />
        <Circle cx={hand.x} cy={hand.y} r={6} fill={SKIN} />
        {past > 0 ? <Line x1={toe} y1={hand.y + 14} x2={hand.x} y2={hand.y + 14} stroke={c.good} strokeWidth={3} strokeLinecap="round" /> : null}
      </Svg>
    </View>
  );
}
