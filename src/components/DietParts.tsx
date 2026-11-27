import React from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Minus, Plus } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { foodLibrary } from '@/mock/foods';
import type { FoodItem } from '@/mock/structure';
import { CardEdge } from '@/ui/Glass';

// ---- the numbers
export const MACRO_PRESETS: Record<string, { p: number; c: number; f: number }> = {
  Balanced: { p: 28, c: 44, f: 28 },
  'High protein': { p: 35, c: 35, f: 30 },
  'Low carb': { p: 30, c: 25, f: 45 },
};
// the grams a calorie target gives for a macro split (protein and carbs are 4 kcal a gram, fat is 9)
export const targetsFor = (kcal: number, preset: string) => {
  const m = MACRO_PRESETS[preset] ?? MACRO_PRESETS.Balanced;
  return { p: Math.round((kcal * m.p) / 100 / 4), c: Math.round((kcal * m.c) / 100 / 4), f: Math.round((kcal * m.f) / 100 / 9) };
};
// protein blue, carbs green, fat yellow, and calories orange, so no two are alike
export const MACRO_COLOR = { p: c.accent, c: c.good, f: '#F5C542' };
export const KCAL_COLOR = '#FF9A4D';

const FAT_SHARE: Record<string, number> = { Breakfast: 0.24, Mains: 0.28, Protein: 0.3, Snacks: 0.35, Fruit: 0.05, Drinks: 0.2 };
// protein, carbs and fat of one food as it stands in the library: protein is known, fat is a share of the calories for its group, carbs are what is left
export function macrosOfLib(x: { kcal: number; protein: number; cat: string }) {
  const f = Math.round((x.kcal * (FAT_SHARE[x.cat] ?? 0.28)) / 9);
  const cb = Math.max(0, Math.round((x.kcal - x.protein * 4 - f * 9) / 4));
  return { p: x.protein, c: cb, f };
}
// one food in a plan, with its servings applied: calories and macros. A food with no macros of its own is looked up by name; else estimated.
export function eff(it: FoodItem) {
  const por = it.por ?? 1;
  const lib = foodLibrary.find((x) => x.name === it.name);
  const base = it.p != null && it.c != null && it.f != null ? { p: it.p, c: it.c, f: it.f } : lib ? macrosOfLib(lib) : { p: Math.round((it.kcal * 0.2) / 4), c: Math.round((it.kcal * 0.5) / 4), f: Math.round((it.kcal * 0.3) / 9) };
  return { k: Math.round(it.kcal * por), p: Math.round(base.p * por), c: Math.round(base.c * por), f: Math.round(base.f * por), por, mark: it.mark ?? lib?.mark ?? 'veg', serving: it.serving ?? lib?.serving ?? '1 serving' };
}
export function sumOf(items: FoodItem[]) {
  return items.reduce((a, it) => { const e = eff(it); return { k: a.k + e.k, p: a.p + e.p, c: a.c + e.c, f: a.f + e.f }; }, { k: 0, p: 0, c: 0, f: 0 });
}

// ---- small pieces
// the three macros of a food or a meal, each in its colour: "P 22 g  C 60 g  F 12 g"
export function MacroText({ p, c: cb, f, size = 12.5, plain }: { p: number; c: number; f: number; size?: number; plain?: boolean }) {
  // plain: one quiet line with the full names, no colours (on a food card). Otherwise the three letters keep their colours (on a meal).
  const T = ({ l, full, v, col }: { l: string; full: string; v: number; col: string }) => (
    <Text style={{ fontFamily: font.geist500, fontSize: size, lineHeight: size + 6, color: c.muted }}>
      {plain ? l + ' ' : <Text style={{ color: col, fontFamily: font.geist600 }}>{l + ' '}</Text>}{v + ' g'}
    </Text>
  );
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 }}>
      <T l="P" full="Protein" v={p} col={MACRO_COLOR.p} />
      <T l="C" full="Carbs" v={cb} col={MACRO_COLOR.c} />
      <T l="F" full="Fat" v={f} col={MACRO_COLOR.f} />
    </View>
  );
}

// a thin bar split by how much of a meal's calories come from protein, carbs and fat
export function MacroSplit({ p, c: cb, f }: { p: number; c: number; f: number }) {
  const kp = p * 4, kc = cb * 4, kf = f * 9;
  const t = Math.max(1, kp + kc + kf);
  return (
    <View style={{ flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden', gap: 2 }}>
      <View style={{ flex: kp / t, backgroundColor: MACRO_COLOR.p }} />
      <View style={{ flex: kc / t, backgroundColor: MACRO_COLOR.c }} />
      <View style={{ flex: kf / t, backgroundColor: MACRO_COLOR.f }} />
    </View>
  );
}

function Ring({ k, target }: { k: number; target: number }) {
  const R = 48, C = 2 * Math.PI * R;
  const over = k > target + 100;
  const frac = Math.min(1, target ? k / target : 0);
  return (
    <View accessible accessibilityLabel={'Planned ' + k + ' of ' + target + ' kcal'} style={{ width: 120, height: 120 }}>
      <Svg width={120} height={120} viewBox="0 0 120 120">
        <Circle cx={60} cy={60} r={R} fill="none" stroke={c.surface2} strokeWidth={10} />
        <Circle cx={60} cy={60} r={R} fill="none" stroke={KCAL_COLOR} strokeWidth={10} strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - frac)} transform="rotate(-90 60 60)" />
      </Svg>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: font.outfit600, fontSize: 28, lineHeight: 34, letterSpacing: -0.5, color: c.ink }}>{k.toLocaleString()}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 11, lineHeight: 15, color: c.muted }}>{'of ' + target.toLocaleString()}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 11, lineHeight: 15, color: c.muted }}>kcal</Text>
      </View>
    </View>
  );
}

function Bar({ label, v, target, col }: { label: string; v: number; target: number; col: string }) {
  const over = v > target * 1.1;
  return (
    <View accessible accessibilityLabel={label + ' ' + v + ' of ' + target + ' grams'} style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.ink }}>{label}</Text>
        <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 18, color: over ? c.amber : c.muted }}>{v + ' / ' + target + ' g'}</Text>
      </View>
      <View style={{ height: 6, borderRadius: 3, backgroundColor: c.surface3, overflow: 'hidden' }}>
        <View style={{ width: Math.min(100, target ? (v / target) * 100 : 0) + '%', height: 6, borderRadius: 3, backgroundColor: col }} />
      </View>
    </View>
  );
}

// ---- the day's summary, in the style of the member app's diet page: calories as a ring beside protein, carbs and fat against the targets.
// Below it the trainer sets the targets: calories a day and how they split.
export function DaySummary({ day, kcalTarget, preset, onKcal, onPreset, readOnly }: { day: { k: number; p: number; c: number; f: number }; kcalTarget: number; preset: string; onKcal: (v: number) => void; onPreset: (v: string) => void; readOnly?: boolean }) {
  const t = targetsFor(kcalTarget, preset);
  const Step = ({ I, on, press, name }: { I: typeof Plus; on: boolean; press: () => void; name: string }) => (
    <Pressable accessibilityRole="button" accessibilityLabel={name} accessibilityState={{ disabled: !on }} disabled={!on} onPress={press} hitSlop={4} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', opacity: on ? 1 : 0.35 }}>
      <I size={18} color={c.ink} />
    </Pressable>
  );
  return (
    <View style={{ gap: 12 }}>
      <View style={{ borderRadius: 24, backgroundColor: c.card, paddingVertical: 16, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 16, overflow: 'hidden' }}>
        <Ring k={day.k} target={kcalTarget} />
        <View style={{ flex: 1, gap: 10, minWidth: 0 }}>
          <Bar label="Protein" v={day.p} target={t.p} col={MACRO_COLOR.p} />
          <Bar label="Carbs" v={day.c} target={t.c} col={MACRO_COLOR.c} />
          <Bar label="Fat" v={day.f} target={t.f} col={MACRO_COLOR.f} />
        </View>
        <CardEdge radius={24} />
      </View>
      {readOnly ? null : (
        <View style={{ borderRadius: 24, backgroundColor: c.card, padding: 16, gap: 14, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>Daily target</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>The member sees this as their goal for the day.</Text>
            </View>
            <Step I={Minus} on={kcalTarget > 1000} press={() => onKcal(kcalTarget - 50)} name="Less calories" />
            <View style={{ minWidth: 64, alignItems: 'center' }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 24, color: c.ink }}>{kcalTarget.toLocaleString()}</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 11, lineHeight: 15, color: c.muted }}>kcal</Text>
            </View>
            <Step I={Plus} on={kcalTarget < 4000} press={() => onKcal(kcalTarget + 50)} name="More calories" />
          </View>
          <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{'Gives ' + t.p + ' g protein, ' + t.c + ' g carbs and ' + t.f + ' g fat a day.'}</Text>
          <CardEdge radius={24} />
        </View>
      )}
    </View>
  );
}
