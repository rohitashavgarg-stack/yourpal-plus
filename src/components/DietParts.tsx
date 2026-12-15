import React from 'react';
import { haptic } from '@/ui/haptic';
import { Pressable, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { Droplet, Drumstick, Minus, Plus, Wheat } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { foodLibrary } from '@/mock/foods';
import type { FoodItem } from '@/mock/structure';
import { CardEdge, SoftGlow } from '@/ui/Glass';
import { Segmented } from '@/ui/Segmented';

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
export function macrosOfLib(x: { kcal: number; protein: number; cat: string; fat?: number; carbs?: number }) {
  // a food the trainer made carries its own fats and carbs
  if (x.fat !== undefined && x.carbs !== undefined) return { p: x.protein, c: x.carbs, f: x.fat };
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

// the calories as a dial of short ticks: the planned share is lit, the rest stays dim
export function Dial({ k, target, unit = 'kcal', color = KCAL_COLOR, label }: { k: number; target: number; unit?: string; color?: string; label?: string }) {
  const N = 60, S = 112, cx = S / 2, R = 54, len = 8;
  const lit = Math.round(Math.min(1, target ? k / target : 0) * N);
  return (
    <View accessible accessibilityLabel={label ?? 'Planned ' + k + ' of ' + target + ' kcal'} style={{ width: S, height: S }}>
      <Svg width={S} height={S} viewBox={'0 0 ' + S + ' ' + S}>
        {Array.from({ length: N }, (_, i) => {
          const a = (i / N) * 2 * Math.PI - Math.PI / 2;
          const x1 = cx + (R - len) * Math.cos(a), y1 = cx + (R - len) * Math.sin(a);
          const x2 = cx + R * Math.cos(a), y2 = cx + R * Math.sin(a);
          return <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={i < lit ? color : c.surface3} strokeWidth={2.4} strokeLinecap="round" />;
        })}
      </Svg>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: font.outfit600, fontSize: 26, lineHeight: 32, letterSpacing: -0.5, color: c.ink }}>{k.toLocaleString()}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 11, lineHeight: 15, color: c.muted }}>{'of ' + target.toLocaleString()}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 11, lineHeight: 15, color: c.muted }}>{unit}</Text>
      </View>
    </View>
  );
}

// one macro: its icon and grams on top, then a grid of dots that fills from the bottom as the day reaches the target
export function DotColumn({ Icon, label, v, target, col, unit = 'g' }: { Icon: React.ComponentType<{ size?: number; color?: string }>; label: string; v: number; target: number; col: string; unit?: string }) {
  const COLS = 5, ROWS = 6, total = COLS * ROWS;
  const tone = col;
  const lit = Math.round(Math.min(1, target ? v / target : 0) * total);
  return (
    <View accessible accessibilityLabel={label + ' ' + v + ' of ' + target + (unit === 'g' ? ' grams' : ' ' + unit)} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <Icon size={12} color={tone} />
        <Text style={{ fontFamily: font.geist600, fontSize: 12.5, lineHeight: 17, color: tone }}>{v + unit}</Text>
      </View>
      <View style={{ width: COLS * 8 - 3, flexDirection: 'row', flexWrap: 'wrap', gap: 3 }}>
        {Array.from({ length: total }, (_, i) => {
          // dots are numbered from the bottom-left, so the fill rises
          const row = Math.floor(i / COLS), colIx = i % COLS;
          const fromBottom = (ROWS - 1 - row) * COLS + colIx;
          return <View key={i} style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: tone, opacity: fromBottom < lit ? 1 : 0.2 }} />;
        })}
      </View>
    </View>
  );
}

// ---- the day's summary, in the style of the member app's diet page: calories as a ring beside protein, carbs and fat against the targets.
// Below it the trainer sets the targets: calories a day and how they split.
export function DaySummary({ day, kcalTarget, preset, onKcal, onPreset, readOnly }: { day: { k: number; p: number; c: number; f: number }; kcalTarget: number; preset: string; onKcal: (v: number) => void; onPreset: (v: string) => void; readOnly?: boolean }) {
  const t = targetsFor(kcalTarget, preset);
  const Step = ({ I, on, press, name }: { I: typeof Plus; on: boolean; press: () => void; name: string }) => (
    <Pressable accessibilityRole="button" accessibilityLabel={name} accessibilityState={{ disabled: !on }} disabled={!on} onPress={() => { haptic.pick(); press(); }} hitSlop={4} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', opacity: on ? 1 : 0.35 }}>
      <I size={18} color={c.ink} />
    </Pressable>
  );
  return (
    <View style={{ gap: 12 }}>
      <View style={{ paddingVertical: 8, paddingHorizontal: 2, gap: 14 }}>
        {/* a soft glow behind the macros */}
        <View pointerEvents="none" style={{ position: 'absolute', right: -100, top: -65 }}>
          <SoftGlow color={MACRO_COLOR.p} size={280} opacity={0.15} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Dial k={day.k} target={kcalTarget} />
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-start', minWidth: 0 }}>
            <DotColumn Icon={Drumstick} label="Protein" v={day.p} target={t.p} col={MACRO_COLOR.p} />
            <DotColumn Icon={Wheat} label="Carbs" v={day.c} target={t.c} col={MACRO_COLOR.c} />
            <DotColumn Icon={Droplet} label="Fat" v={day.f} target={t.f} col={MACRO_COLOR.f} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 14, rowGap: 2 }}>
          {[['protein', day.p, t.p, MACRO_COLOR.p], ['carbs', day.c, t.c, MACRO_COLOR.c], ['fat', day.f, t.f, MACRO_COLOR.f]].map(([l, v, tg, col]) => (
            <View key={l as string} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: col as string }} />
              <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, color: c.muted }}>{l + ' ' + v + ' / ' + tg + ' g'}</Text>
            </View>
          ))}
        </View>
      </View>
      {readOnly ? null : (
        <View style={{ borderRadius: 24, backgroundColor: c.card, padding: 16, gap: 14, overflow: 'hidden' }}>
          <View>
            <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>Calorie target</Text>
            <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>The member sees this as their goal for the day.</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Step I={Minus} on={kcalTarget > 1000} press={() => onKcal(kcalTarget - 50)} name="Less calories" />
            <Text numberOfLines={1} style={{ flex: 1, textAlign: 'center', fontFamily: font.geist600, fontSize: 24, lineHeight: 30, letterSpacing: -0.5, color: c.ink }}>{kcalTarget.toLocaleString()}<Text style={{ fontFamily: font.geist400, fontSize: 14, color: c.muted }}>{' kcal'}</Text></Text>
            <Step I={Plus} on={kcalTarget < 4000} press={() => onKcal(kcalTarget + 50)} name="More calories" />
          </View>
          <Segmented items={Object.keys(MACRO_PRESETS)} value={preset} onChange={onPreset} />
          <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{'Gives ' + t.p + ' g protein, ' + t.c + ' g carbs and ' + t.f + ' g fat a day.'}</Text>
          <CardEdge radius={24} />
        </View>
      )}
    </View>
  );
}
