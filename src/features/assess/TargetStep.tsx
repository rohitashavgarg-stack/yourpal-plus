import React from 'react';
import { Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Pressable } from 'react-native';
import { c, font } from '@/theme/tokens';
import { Heading, NumField } from './parts';

// Target weight: one text field, with what it means against the weight on file underneath.
export function TargetStep({ goal, targetKg, onTarget, fromKg }: { goal: string; targetKg: number; onTarget: (kg: number) => void; fromKg: number }) {
  const diff = Math.round((targetKg - fromKg) * 10) / 10;
  const wrongWay = (goal === 'Weight loss' && diff > 0) || (goal === 'Weight gain' && diff < 0);
  return (
    <View style={{ gap: 28 }}>
      <Heading title="Target weight" sub="The weight your client wants to reach." />
      <NumField label="Target weight" unit="kg" value={targetKg} onChange={(n) => { if (n != null) onTarget(n); }} lo={30} hi={250} decimal hint />
      <View accessible style={{ borderRadius: 20, padding: 16, gap: 4, backgroundColor: wrongWay ? c.amberFill : c.surface2 }}>
        <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{'Weight on file ' + fromKg + ' kg'}</Text>
        <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: wrongWay ? c.amber : c.ink }}>
          {wrongWay ? 'The target is on the wrong side of ' + fromKg + ' kg for this goal' : diff === 0 ? 'Same as the weight on file' : Math.abs(diff) + ' kg to ' + (diff < 0 ? 'lose' : 'gain')}
        </Text>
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
      <Heading title="Duration" sub={'How many days does your client want to take for ' + goal.toLowerCase() + '?'} />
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
