import React, { useRef } from 'react';
import { PanResponder, Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { AlarmClock, Moon } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { Heading } from './parts';

// Sleep and wake up time on a 24 hour clock, as in the design: a thick ring, a blue arc from bedtime to wake up time, a handle at each end (drag either one), the two times in the middle
// and the sleep duration underneath. Times move in 10 minute steps. 0 is at the top, 6 on the right, 12 at the bottom, 18 on the left.

const SIZE = 300, MID = SIZE / 2, R = 126, SW = 44;
const DAY = 1440, STEP = 10;
const pt = (min: number, r = R) => { const a = ((min / DAY) * 360 - 90) * (Math.PI / 180); return { x: MID + r * Math.cos(a), y: MID + r * Math.sin(a) }; };
const tick = () => { try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch { /* no haptics */ } };

export const fmt = (m: number) => { const h = Math.floor(m / 60) % 24; const mm = m % 60; return { t: String(h % 12 === 0 ? 12 : h % 12).padStart(2, '0') + ':' + String(mm).padStart(2, '0'), ap: h < 12 ? 'am' : 'pm' }; };
export const sleepMinutes = (bed: number, wake: number) => (wake - bed + DAY) % DAY || DAY;
export const durationText = (min: number) => { const h = Math.floor(min / 60), m = min % 60; return h + (h === 1 ? ' hour' : ' hours') + (m ? ' ' + m + ' minutes' : ''); };

export function SleepClock({ bed, wake, onChange }: { bed: number; wake: number; onChange: (bed: number, wake: number) => void }) {
  const cur = useRef({ bed, wake });
  cur.current = { bed, wake };
  const drag = useRef<'bed' | 'wake' | null>(null);
  const toMin = (x: number, y: number) => { const deg = ((Math.atan2(y - MID, x - MID) * 180) / Math.PI + 90 + 360) % 360; return (Math.round(((deg / 360) * DAY) / STEP) * STEP) % DAY; };
  const gap = (a: number, b: number) => { const d = Math.abs(a - b) % DAY; return Math.min(d, DAY - d); };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => { const m = toMin(e.nativeEvent.locationX, e.nativeEvent.locationY); drag.current = gap(m, cur.current.bed) <= gap(m, cur.current.wake) ? 'bed' : 'wake'; },
    onPanResponderMove: (e) => {
      const m = toMin(e.nativeEvent.locationX, e.nativeEvent.locationY);
      const { bed: b, wake: w } = cur.current;
      if (drag.current === 'bed' && m !== b) { tick(); onChange(m, w); }
      if (drag.current === 'wake' && m !== w) { tick(); onChange(b, m); }
    },
  })).current;

  const dur = sleepMinutes(bed, wake);
  const s = pt(bed), e = pt(wake);
  const arc = 'M' + s.x + ' ' + s.y + ' A' + R + ' ' + R + ' 0 ' + (dur > DAY / 2 ? 1 : 0) + ' 1 ' + e.x + ' ' + e.y;
  const B = fmt(bed), W = fmt(wake);
  const label = (m: number, t: string) => { const p = pt(m, 84); return <Text key={t} style={{ position: 'absolute', left: p.x - 16, top: p.y - 11, width: 32, textAlign: 'center', fontFamily: font.geist500, fontSize: 14, lineHeight: 22, color: c.muted }}>{t}</Text>; };
  return (
    <View style={{ alignItems: 'center', gap: 28 }}>
      <View accessibilityRole="adjustable" accessibilityLabel={'Sleep from ' + B.t + ' ' + B.ap + ' to ' + W.t + ' ' + W.ap} {...pan.panHandlers} style={{ width: SIZE, height: SIZE }}>
        <Svg width={SIZE} height={SIZE} pointerEvents="none">
          <Circle cx={MID} cy={MID} r={R} stroke={c.surface3} strokeWidth={SW} fill="none" />
          {Array.from({ length: 24 }, (_, i) => { const a = pt(i * 60, 96), b = pt(i * 60, 102 + (i % 6 === 0 ? 4 : 0)); return <Line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={c.chipLine} strokeWidth={i % 6 === 0 ? 2 : 1} />; })}
          <Path d={arc} stroke={c.btn} strokeWidth={SW} strokeLinecap="round" fill="none" />
        </Svg>
        {[[0, '0'], [360, '6'], [720, '12'], [1080, '18']].map(([m, t]) => label(m as number, t as string))}
        <View pointerEvents="none" style={{ position: 'absolute', left: s.x - 20, top: s.y - 20, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: c.white }}><Moon size={20} color={c.btn} /></View>
        <View pointerEvents="none" style={{ position: 'absolute', left: e.x - 20, top: e.y - 20, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: c.white }}><AlarmClock size={20} color={c.btn} /></View>
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}><Moon size={16} color={c.muted} /><Text style={{ fontFamily: font.geist400, fontSize: 36, lineHeight: 44, letterSpacing: -1, color: c.ink }}>{B.t}</Text><Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 20, color: c.muted }}>{B.ap}</Text></View>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}><AlarmClock size={16} color={c.muted} /><Text style={{ fontFamily: font.geist400, fontSize: 36, lineHeight: 44, letterSpacing: -1, color: c.ink }}>{W.t}</Text><Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 20, color: c.muted }}>{W.ap}</Text></View>
        </View>
      </View>
      <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>Sleep duration: <Text style={{ fontFamily: font.geist600, color: c.ink }}>{durationText(dur)}</Text></Text>
    </View>
  );
}

export function SleepStep({ bed, wake, onChange, name }: { bed: number; wake: number; onChange: (bed: number, wake: number) => void; name: string }) {
  const dur = sleepMinutes(bed, wake);
  const note = dur < 360 ? name + ' sleeps less than the 7 to 9 hours most adults need' : dur <= 540 ? 'That is within the 7 to 9 hours most adults need' : 'That is more than most adults need';
  return (
    <View style={{ gap: 28 }}>
      <Heading title="Sleep and wake up time" sub={'When does ' + name + ' usually go to bed and wake up? Drag the moon and the alarm round the clock.'} />
      <SleepClock bed={bed} wake={wake} onChange={onChange} />
      <Text style={{ textAlign: 'center', fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{note}</Text>
    </View>
  );
}
