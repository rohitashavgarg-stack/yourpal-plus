import React, { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { Target } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { CardEdge } from '@/ui/Glass';
import type { Member } from '@/mock/data';
import type { Story } from '@/mock/memberStory';
import { Glow } from './TrendCards';

const AMBER = '#E8A33D';
const MINT = '#2EE6A8';
const hash = (t: string) => { let h = 0; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };

// The goal on Progress is the long view, not the status: the member's line from the start week to now, against the planned pace to the target date, with Start, Now and Target underneath.
// Weight goals draw kilos; other goals draw the share of the goal done.
export function GoalJourney({ m, story }: { m: Member; story: Story }) {
  const [w, setW] = useState(0);
  const kg = /Lose|Gain|Build/i.test(m.goal);
  const frac = Math.min(1, m.week / Math.max(1, m.weeks)); // share of the goal's time used
  const weeks = Math.max(1, m.weeks), now = Math.min(m.week, weeks);
  const h = hash(m.id);
  const start = kg ? story.weight.start : 0;
  const aim = kg ? story.weight.aim : 100;
  const cur = kg ? story.weight.now : Math.round(m.goalDone * 100);
  const actual = Array.from({ length: now + 1 }, (_, i) => {
    if (i === 0) return start;
    if (i === now) return cur;
    const wob = (((h >> i) % 5) - 2) * (kg ? 0.15 : 1.5);
    return start + (cur - start) * Math.pow(i / now, 0.9) + wob;
  });
  const plan = (i: number) => start + (aim - start) * (i / weeks);
  const all = [...actual, start, aim];
  const lo = Math.min(...all), hi = Math.max(...all), span = hi - lo || 1;
  const H = 150, pad = 12;
  const cw = Math.max(1, w);
  const x = (i: number) => pad + (i / weeks) * (cw - pad * 2);
  const y = (v: number) => 12 + (1 - (v - lo) / span) * (H - 24);
  const line = actual.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ');
  const behind = kg ? m.goalDone < frac - 0.01 : cur < plan(now) - 1;
  const col = behind ? AMBER : MINT;
  const unit = kg ? ' kg' : '%';
  const f = (v: number) => (kg ? v.toFixed(1) : String(Math.round(v)));
  // the gap is worked out the same way as on the Overview goal card, so both say the same number
  const diff = kg ? Math.round(Math.abs(m.goalDone - frac) * story.goalKg * 10) / 10 : Math.abs(cur - plan(now));
  const on = diff < (kg ? 0.1 : 1);
  const lead = on ? 'On the planned line' : kg ? diff.toFixed(1) + ' kg' : Math.round(diff) + '%';
  const rest = on ? '' : behind ? ' behind the planned line' : ' ahead of the planned line';
  const verdict = lead + rest;
  return (
    <View style={{ borderRadius: 24, backgroundColor: c.card, padding: 16, gap: 12, overflow: 'hidden' }}>
      <Glow color={col} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: col + '26', alignItems: 'center', justifyContent: 'center' }}><Target size={17} color={col} /></View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{m.goal}</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>{'2 Sep to 30 Nov, week ' + now + ' of ' + weeks}</Text>
        </View>
      </View>
      <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}><Text style={{ fontFamily: font.geist600, color: col }}>{lead}</Text>{rest}</Text>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessible accessibilityRole="image" accessibilityLabel={m.goal + '. Start ' + f(start) + unit + ', now ' + f(cur) + unit + ', target ' + f(aim) + unit + '. ' + verdict} style={{ height: H }}>
        {w > 0 ? (
          <Svg width={cw} height={H}>
            <Line x1={pad} x2={cw - pad} y1={y(aim)} y2={y(aim)} stroke={c.line} strokeWidth={1} />
            <Line x1={x(0)} y1={y(start)} x2={x(weeks)} y2={y(aim)} stroke={c.muted} strokeWidth={1.5} strokeDasharray="5 5" />
            <Line x1={x(now)} x2={x(now)} y1={8} y2={H - 4} stroke={c.line} strokeWidth={1} />
            <Path d={line} fill="none" stroke={col} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
            {actual.map((v, i) => <Circle key={i} cx={x(i)} cy={y(v)} r={i === now ? 6 : 3} fill={i === now ? c.ink : col} />)}
            <Circle cx={x(weeks)} cy={y(aim)} r={5} fill={c.card} stroke={c.ink} strokeWidth={2} />
          </Svg>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 14, height: 3, borderRadius: 2, backgroundColor: col }} /><Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 16, color: c.muted }}>{m.name.split(' ')[0]}</Text></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 14, borderTopWidth: 2, borderStyle: 'dashed', borderColor: c.muted }} /><Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 16, color: c.muted }}>Planned pace</Text></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[{ l: 'Start', v: f(start) }, { l: 'Now', v: f(cur) }, { l: 'Target', v: f(aim) }].map((s) => (
          <View key={s.l} style={{ flex: 1, borderRadius: 16, backgroundColor: c.surface2, paddingVertical: 10, paddingHorizontal: 12 }}>
            <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 16, color: c.muted }}>{s.l}</Text>
            <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{s.v}<Text style={{ fontFamily: font.geist400, fontSize: 13, color: c.muted }}>{unit}</Text></Text>
          </View>
        ))}
      </View>
      <CardEdge radius={24} />
    </View>
  );
}
