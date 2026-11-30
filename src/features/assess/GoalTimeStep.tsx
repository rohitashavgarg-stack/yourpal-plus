import React, { useRef, useState } from 'react';
import { PanResponder, Pressable, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Minus, Plus } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { BigNumber } from './parts';

// One screen for the target and the time: the target weight with minus and plus (for a weight goal), then a slider of weeks with the pace it means, so a trainer
// sees at once whether the goal is realistic. The slider, not a ruler, because time is a span you choose and not a quantity you measure.

const tick = () => { try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch { /* no haptics */ } };
const MAX_W = 52;
const PRESETS = [{ l: '1 month', w: 4 }, { l: '2 months', w: 9 }, { l: '3 months', w: 13 }, { l: '6 months', w: 26 }, { l: '1 year', w: 52 }];
const fmtDate = (days: number) => { const d = new Date(); d.setDate(d.getDate() + days); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
const span = (w: number) => (w < 5 ? w + (w === 1 ? ' week' : ' weeks') : w < 52 ? Math.round(w / 4.345) + ' months' : '1 year');

function RoundBtn({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ width: 52, height: 52, borderRadius: 26, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.94 : 1 }] })}>
      {children}
    </Pressable>
  );
}

/** A slider of weeks: drag the handle or tap anywhere on the track. A small mark for each month. */
function WeeksSlider({ weeks, onChange }: { weeks: number; onChange: (w: number) => void }) {
  const [w, setW] = useState(300);
  const last = useRef(weeks);
  const widthRef = useRef(300);
  const toWeeks = (x: number) => Math.max(1, Math.min(MAX_W, Math.round(1 + (x / (widthRef.current - 28)) * (MAX_W - 1))));
  const move = (x: number) => { const v = toWeeks(x - 14); if (v !== last.current) { last.current = v; tick(); onChange(v); } };
  const pan = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => move(e.nativeEvent.locationX),
    onPanResponderMove: (e) => move(e.nativeEvent.locationX),
  })).current;
  const x = ((weeks - 1) / (MAX_W - 1)) * (w - 28);
  return (
    <View accessibilityRole="adjustable" accessibilityLabel={'Time to reach the goal, ' + span(weeks)} accessibilityValue={{ min: 1, max: MAX_W, now: weeks }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => onChange(Math.max(1, Math.min(MAX_W, weeks + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}
      onLayout={(e) => { setW(e.nativeEvent.layout.width); widthRef.current = e.nativeEvent.layout.width; }} {...pan.panHandlers} style={{ height: 64, justifyContent: 'center' }}>
      <View pointerEvents="none" style={{ height: 8, borderRadius: 4, backgroundColor: c.surface3, marginHorizontal: 14 }}>
        <View style={{ width: x, height: 8, borderRadius: 4, backgroundColor: c.btn }} />
      </View>
      {Array.from({ length: 12 }, (_, k) => { const wk = Math.round((k + 1) * 4.345); return <View key={k} pointerEvents="none" style={{ position: 'absolute', left: 14 + ((wk - 1) / (MAX_W - 1)) * (w - 28) - 1, top: 38, width: 2, height: 6, borderRadius: 1, backgroundColor: c.chipLine }} />; })}
      <View pointerEvents="none" style={{ position: 'absolute', left: x, top: 18, width: 28, height: 28, borderRadius: 14, backgroundColor: c.white, shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, borderWidth: 4, borderColor: c.btn }} />
    </View>
  );
}

export function GoalTimeStep({ goal, weighGoal, targetKg, onTarget, days, onDays, fromKg }: { goal: string; weighGoal: boolean; targetKg: number; onTarget: (kg: number) => void; days: number; onDays: (d: number) => void; fromKg: number }) {
  const weeks = Math.max(1, Math.min(MAX_W, Math.round(days / 7)));
  const diff = Math.round((targetKg - fromKg) * 10) / 10;
  const perWeek = Math.abs(diff) / weeks;
  const wrongWay = (goal === 'Weight loss' && diff > 0) || (goal === 'Weight gain' && diff < 0);
  const fast = perWeek > 1;
  const pace = wrongWay ? { t: 'The target is on the wrong side of ' + fromKg + ' kg for this goal', warn: true }
    : diff === 0 ? { t: 'Same as the weight on file, ' + fromKg + ' kg', warn: false }
    : { t: (perWeek < 0.1 ? 'Under 0.1' : (Math.round(perWeek * 10) / 10).toString()) + ' kg a week, ' + (fast ? 'fast. Most people cannot keep this up' : perWeek > 0.7 ? 'steady' : 'comfortable'), warn: fast };
  const setTarget = (v: number) => onTarget(Math.max(30, Math.min(250, Math.round(v * 10) / 10)));
  const commit = (t: string) => { const n = parseFloat(t.replace(',', '.')); if (!isFinite(n) || n < 30 || n > 250) return false; setTarget(n); return true; };
  return (
    <View style={{ gap: 28 }}>
      <View style={{ gap: 4 }}>
        <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink }}>{weighGoal ? 'Target and time' : 'How long to reach it?'}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted }}>{weighGoal ? 'The weight your client wants, and how long to take.' : 'How long does your client want to take for ' + goal.toLowerCase() + '?'}</Text>
      </View>

      {weighGoal ? (
        <View style={{ gap: 10 }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 12.5, lineHeight: 17, letterSpacing: 1.2, color: c.muted }}>TARGET WEIGHT</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <RoundBtn label="Less weight" onPress={() => { tick(); setTarget(targetKg - 0.5); }}><Minus size={22} color={c.ink} /></RoundBtn>
            <BigNumber title="Target weight" big={targetKg.toFixed(1)} unit="kg" hint="Between 30 and 250 kg" keyboard="decimal-pad" size={60} onCommit={commit} />
            <RoundBtn label="More weight" onPress={() => { tick(); setTarget(targetKg + 0.5); }}><Plus size={22} color={c.ink} /></RoundBtn>
          </View>
        </View>
      ) : null}

      <View style={{ gap: 6 }}>
        <Text style={{ fontFamily: font.geist600, fontSize: 12.5, lineHeight: 17, letterSpacing: 1.2, color: c.muted }}>TIME TO REACH IT</Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
          <Text style={{ fontFamily: font.geist400, fontSize: 44, lineHeight: 52, letterSpacing: -1.6, color: c.ink }}>{span(weeks)}</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 21, color: c.muted }}>{'by ' + fmtDate(days)}</Text>
        </View>
        <WeeksSlider weeks={weeks} onChange={(w) => onDays(w * 7)} />
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {PRESETS.map((p) => {
            const on = p.w === weeks;
            return (
              <Pressable key={p.l} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={p.l} onPress={() => { tick(); onDays(p.w * 7); }} style={{ height: 44, paddingHorizontal: 16, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.white : c.surface2 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{p.l}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {weighGoal ? (
        <View accessible accessibilityLabel={pace.t} style={{ borderRadius: 20, padding: 16, gap: 4, backgroundColor: pace.warn ? c.amberFill : c.surface2 }}>
          <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{diff === 0 ? 'Change' : Math.abs(diff) + ' kg to ' + (diff < 0 ? 'lose' : 'gain') + ' in ' + span(weeks)}</Text>
          <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: pace.warn ? c.amber : c.ink }}>{pace.t}</Text>
        </View>
      ) : null}
    </View>
  );
}
