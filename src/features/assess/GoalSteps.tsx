import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { GOAL_ICON } from '@/ui/goalIcons';
import { Ruler } from '@/ui/Ruler';
import { GOALS } from './flow';
import { BigNumber, UnitPill } from './parts';

// Screens 1 to 4 of the assessment: the goal, the target weight, the days to reach it, and the weight today.

const Heading = ({ title, sub }: { title: string; sub: string }) => (
  <View style={{ gap: 4 }}>
    <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink }}>{title}</Text>
    <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted }}>{sub}</Text>
  </View>
);

/** What does the client want to achieve: one of a set, in a grid of cards. */
export function GoalStep({ goal, onChange }: { goal: string; onChange: (g: string) => void }) {
  return (
    <View style={{ gap: 20 }}>
      <Heading title="What is the goal?" sub="Pick the one your client wants most. It shapes the rest of the assessment." />
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {GOALS.map((g) => {
          const on = g === goal;
          const Icon = GOAL_ICON[g];
          return (
            <Pressable key={g} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={g} onPress={() => onChange(g)} style={{ width: '48%', flexGrow: 1, height: 104, borderRadius: 22, padding: 14, justifyContent: 'space-between', backgroundColor: c.card, borderWidth: on ? 2 : 1, borderColor: on ? c.white : c.line }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>{Icon ? <Icon size={20} color={on ? c.white : c.accent} /> : null}</View>
                {on ? <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' }}><Check size={15} color={c.dark} strokeWidth={3} /></View> : null}
              </View>
              <Text style={{ fontFamily: font.geist600, fontSize: 15.5, lineHeight: 21, color: c.ink }}>{g}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const KG_LB = 2.20462;
const r1 = (n: number) => Math.round(n * 10) / 10;

/** A weight with a big number and a horizontal ruler underneath, in kg or lb. Used for the target and for the weight today. */
export function WeightStep({ title, sub, label, kg, onChange, chip }: { title: string; sub: string; label: string; kg: number; onChange: (kg: number) => void; chip?: React.ReactNode }) {
  const [unit, setUnit] = useState<'kg' | 'lb'>('kg');
  const shown = unit === 'kg' ? kg : r1(kg * KG_LB);
  const lo = unit === 'kg' ? 30 : 66, hi = unit === 'kg' ? 250 : 551;
  const toKg = (v: number) => (unit === 'kg' ? v : v / KG_LB);
  const commit = (t: string) => { const n = parseFloat(t.replace(',', '.')); if (!isFinite(n) || n < lo || n > hi) return false; onChange(r1(toKg(n))); return true; };
  return (
    <View style={{ gap: 28 }}>
      <Heading title={title} sub={sub} />
      <View style={{ alignItems: 'center', gap: 12, paddingTop: 16 }}>
        <BigNumber title={label} big={String(shown)} unit={unit} hint={'Between ' + lo + ' and ' + hi + ' ' + unit} keyboard="decimal-pad" onCommit={commit} />
        {chip ? <View>{chip}</View> : null}
      </View>
      <Ruler key={unit} accessibilityLabel={label + ' in ' + unit} value={shown} onChange={(v) => onChange(r1(toKg(v)))} min={lo} max={hi} step={unit === 'kg' ? 0.1 : 0.2} decimals={1} majorEvery={unit === 'kg' ? 10 : 5} markEvery={5} label={(v) => String(Math.round(v))} />
      <View style={{ alignItems: 'center' }}><UnitPill<'kg' | 'lb'> center label="Weight unit" value={unit} onChange={setUnit} options={[{ value: 'kg', label: 'kg' }, { value: 'lb', label: 'lb' }]} /></View>
    </View>
  );
}

const PRESETS = [30, 60, 90, 180];
const fmtDate = (days: number) => { const d = new Date(); d.setDate(d.getDate() + days); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };

/** In how many days does the client want to reach the goal: a big number of days, a ruler, a few common choices, and the date it lands on. */
export function DaysStep({ days, onChange }: { days: number; onChange: (d: number) => void }) {
  const commit = (t: string) => { const n = parseInt(t, 10); if (!isFinite(n) || n < 7 || n > 365) return false; onChange(n); return true; };
  return (
    <View style={{ gap: 28 }}>
      <Heading title="In how many days?" sub="How long does your client want to take to reach the goal?" />
      <View style={{ alignItems: 'center', gap: 12, paddingTop: 16 }}>
        <BigNumber title="Days" big={String(days)} unit="days" hint="Between 7 and 365 days" onCommit={commit} />
        <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>{'Reaching it by ' + fmtDate(days)}</Text>
      </View>
      <Ruler accessibilityLabel="Days to reach the goal" value={days} onChange={onChange} min={7} max={365} step={1} majorEvery={10} markEvery={5} label={(v) => String(Math.round(v))} />
      <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', justifyContent: 'center', gap: 8 }}>
        {PRESETS.map((p) => {
          const on = p === days;
          return (
            <Pressable key={p} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={p + ' days'} onPress={() => onChange(p)} style={{ height: 44, minWidth: 64, paddingHorizontal: 16, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.white : c.surface2 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{p + ' d'}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
