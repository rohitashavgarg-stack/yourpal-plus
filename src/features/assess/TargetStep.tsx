import React from 'react';
import { PanResponder, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Pressable } from 'react-native';
import { c, font } from '@/theme/tokens';
import { BigNumber, Heading, NumField } from './parts';

const tick = () => { try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch { /* no haptics */ } };

/** A slider: drag the handle or tap the track. Moves in half kilos and ticks as it goes. */
function Slider({ value, min, max, step, onChange, label }: { value: number; min: number; max: number; step: number; onChange: (v: number) => void; label: string }) {
  const [w, setW] = React.useState(300);
  const widthRef = React.useRef(300);
  const last = React.useRef(value);
  const at = (x: number) => { const t = Math.max(0, Math.min(1, (x - 14) / (widthRef.current - 28))); return Math.round((min + t * (max - min)) / step) * step; };
  const move = (x: number) => { const v = at(x); if (v !== last.current) { last.current = v; tick(); onChange(v); } };
  const pan = React.useRef(PanResponder.create({ onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: () => true, onPanResponderGrant: (e) => move(e.nativeEvent.locationX), onPanResponderMove: (e) => move(e.nativeEvent.locationX) })).current;
  const x = ((value - min) / (max - min)) * (w - 28);
  return (
    <View accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min, max, now: value }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => onChange(Math.max(min, Math.min(max, value + (e.nativeEvent.actionName === 'increment' ? step : -step))))}
      onLayout={(e) => { setW(e.nativeEvent.layout.width); widthRef.current = e.nativeEvent.layout.width; }} {...pan.panHandlers} style={{ height: 64, justifyContent: 'center' }}>
      <View pointerEvents="none" style={{ height: 8, borderRadius: 4, backgroundColor: c.surface3, marginHorizontal: 14 }}>
        <View style={{ width: x, height: 8, borderRadius: 4, backgroundColor: c.btn }} />
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: x, top: 18, width: 28, height: 28, borderRadius: 14, backgroundColor: c.white, borderWidth: 4, borderColor: c.btn }} />
    </View>
  );
}

// Target weight: a big number (tap to type) and a slider. The slider runs from the weight on file to 40 kg in the direction of the goal, so it always moves the right way.
export function TargetStep({ goal, targetKg, onTarget, fromKg }: { goal: string; targetKg: number; onTarget: (kg: number) => void; fromKg: number }) {
  const gain = goal === 'Weight gain';
  const min = gain ? Math.round(fromKg) : Math.max(30, Math.round(fromKg) - 40);
  const max = gain ? Math.min(250, Math.round(fromKg) + 40) : Math.round(fromKg);
  const diff = Math.round((targetKg - fromKg) * 10) / 10;
  const commit = (t: string) => { const n = parseFloat(t.replace(',', '.')); if (!isFinite(n) || n < 30 || n > 250) return false; onTarget(Math.round(n * 10) / 10); return true; };
  return (
    <View style={{ gap: 28 }}>
      <Heading title="Target weight" sub="The weight your client wants to reach." />
      <View style={{ alignItems: 'center', paddingTop: 12 }}>
        <BigNumber title="Target weight" big={targetKg.toFixed(1)} unit="kg" hint="Between 30 and 250 kg" keyboard="decimal-pad" size={64} onCommit={commit} />
      </View>
      <View style={{ gap: 4 }}>
        <Slider label="Target weight in kilograms" value={Math.max(min, Math.min(max, targetKg))} min={min} max={max} step={0.5} onChange={onTarget} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 4 }}>
          <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{min + ' kg'}</Text>
          <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{max + ' kg'}</Text>
        </View>
      </View>
      <View accessible style={{ borderRadius: 20, padding: 16, gap: 4, backgroundColor: c.surface2 }}>
        <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{'Weight on file ' + fromKg + ' kg'}</Text>
        <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{diff === 0 ? 'Same as the weight on file' : Math.abs(diff) + ' kg to ' + (diff < 0 ? 'lose' : 'gain')}</Text>
      </View>
    </View>
  );
}

const PRESETS = [{ l: '30 days', d: 30 }, { l: '60 days', d: 60 }, { l: '90 days', d: 90 }, { l: '180 days', d: 180 }, { l: '1 year', d: 365 }];
const fmtDate = (days: number) => { const d = new Date(); d.setDate(d.getDate() + days); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };

// Duration: a text field in days, a few common choices, the date it lands on and (for a weight goal) the pace it means.
export function DurationStep({ goal, weighGoal, days, onDays, targetKg, fromKg }: { goal: string; weighGoal: boolean; days: number; onDays: (d: number) => void; targetKg: number; fromKg: number }) {
  const [key, setKey] = React.useState(0); // a choice rewrites the field
  const diff = Math.round((targetKg - fromKg) * 10) / 10;
  const perWeek = Math.abs(diff) / Math.max(1, days / 7);
  const fast = perWeek > 1;
  const pace = diff === 0 ? 'Same as the weight on file' : (perWeek < 0.1 ? 'Under 0.1' : (Math.round(perWeek * 10) / 10).toString()) + ' kg a week, ' + (fast ? 'fast. Most people cannot keep this up' : perWeek > 0.7 ? 'steady' : 'comfortable');
  return (
    <View style={{ gap: 28 }}>
      <Heading title="Duration" sub={'How many days should ' + goal.toLowerCase() + ' take? A realistic date keeps the plan something to keep up.'} />
      <View style={{ gap: 8 }}>
        <NumField key={key} label="Days" unit="days" value={days} onChange={(n) => { if (n != null) onDays(n); }} lo={7} hi={365} hint />
        <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>{'Reaching it by ' + fmtDate(days)}</Text>
      </View>
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {PRESETS.map((p) => {
          const on = p.d === days;
          return (
            <Pressable key={p.l} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={p.l} onPress={() => { try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch { /* no haptics */ } onDays(p.d); setKey((k) => k + 1); }} style={{ height: 44, paddingHorizontal: 16, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.white : c.surface2 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{p.l}</Text>
            </Pressable>
          );
        })}
      </View>
      {weighGoal ? (
        <View accessible accessibilityLabel={pace} style={{ borderRadius: 20, padding: 16, gap: 4, backgroundColor: fast ? c.amberFill : c.surface2 }}>
          <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{diff === 0 ? 'Change' : Math.abs(diff) + ' kg to ' + (diff < 0 ? 'lose' : 'gain') + ' in ' + days + ' days'}</Text>
          <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: fast ? c.amber : c.ink }}>{pace}</Text>
        </View>
      ) : null}
    </View>
  );
}
