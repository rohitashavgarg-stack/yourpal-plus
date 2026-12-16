import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { Ruler } from '@/ui/Ruler';
import { BigNumber, Heading } from './parts';
import { StopSlider } from '@/components/StopSlider';
import { FlexFigure } from './FlexFigure';

// The four tests. Each one is done with the client in front of the trainer, so each page does the job: a timer for the step test and the breath-hold, a ruler for the reach,
// and weights with a ruler for the lifts. Every test can also be marked as not done today.

type X = Record<string, any>;
type P = { x: X; set: (k: string, v: any) => void; name: string };
const buzz = (ok = false) => { try { ok ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch { /* no haptics */ } };
const mmss = (s: number) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

/** Seconds counting down (or up), with start, pause and reset. */
function useClock(from: number, down: boolean, onDone?: () => void) {
  const [s, setS] = useState(from);
  const [on, setOn] = useState(false);
  const done = useRef(onDone); done.current = onDone;
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => setS((v) => {
      const n = down ? v - 1 : v + 1;
      if (down && n <= 0) { setOn(false); buzz(true); done.current?.(); return 0; }
      return n;
    }), 1000);
    return () => clearInterval(t);
  }, [on, down]);
  return { s, on, start: () => { buzz(); setOn(true); }, pause: () => setOn(false), reset: () => { setOn(false); setS(from); }, setS };
}

function Ring({ t, total, label, sub, tint, onEdit, edit, decimal }: { t: string; total: number; label: number; sub: string; tint?: string; onEdit?: (text: string) => boolean; edit?: string; decimal?: boolean }) {
  const R = 96, C = 2 * Math.PI * R, p = Math.max(0, Math.min(1, label / total));
  const [typing, setTyping] = useState(false);
  const [text, setText] = useState('');
  const commit = () => { if (onEdit && text.trim() !== '') onEdit(text); setTyping(false); };
  return (
    <View style={{ width: 232, height: 232, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={232} height={232} style={{ position: 'absolute' }}>
        <Circle cx={116} cy={116} r={R} stroke={c.surface3} strokeWidth={14} fill="none" />
        <Circle cx={116} cy={116} r={R} stroke={tint ?? c.btn} strokeWidth={14} fill="none" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - p)} transform="rotate(-90 116 116)" />
      </Svg>
      {typing ? (
        <TextInput autoFocus value={text} onChangeText={(v) => setText(v.replace(decimal ? /[^\d.]/g : /[^\d:]/g, ''))} keyboardType={decimal ? 'decimal-pad' : 'number-pad'} onSubmitEditing={commit} onBlur={commit} accessibilityLabel={edit ?? 'Edit the time'} style={{ width: 150, textAlign: 'center', fontFamily: font.geist400, fontSize: 52, lineHeight: 60, letterSpacing: -2, color: c.ink, padding: 0, outlineStyle: 'none' } as never} />
      ) : (
        <Pressable disabled={!onEdit} accessibilityRole={onEdit ? 'button' : undefined} accessibilityLabel={onEdit ? t + '. Tap to edit' : t} onPress={() => { setText(t.includes(':') && label >= 60 ? t : String(label)); setTyping(true); }} hitSlop={10}>
          <Text style={{ fontFamily: font.geist400, fontSize: 52, lineHeight: 60, letterSpacing: -2, color: c.ink }}>{t}</Text>
        </Pressable>
      )}
      <Text style={{ fontFamily: font.geist600, fontSize: 12.5, lineHeight: 17, letterSpacing: 1.2, color: tint && tint !== c.btn ? tint : c.muted }}>{sub.toUpperCase()}</Text>
    </View>
  );
}

const Round = ({ label, onPress, big, children }: { label: string; onPress: () => void; big?: boolean; children: React.ReactNode }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ width: big ? 72 : 52, height: big ? 72 : 52, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: big ? c.white : c.surface2, transform: [{ scale: pressed ? 0.94 : 1 }] })}>{children}</Pressable>
);

/** Cardiovascular endurance: the treadmill test. The speed they kept, in km/h, typed in the ring or moved with plus and minus. */
const parseRun = (t: string) => {
  const m = t.trim();
  if (m.includes(':')) { const [mm, ss] = m.split(':'); return (parseInt(mm || '0', 10) || 0) * 60 + (parseInt(ss || '0', 10) || 0); }
  return parseInt(m, 10) || 0;
};
export function CardioStep({ x, set }: P) {
  const v: number = x.cardio ?? 0;
  const nudge = (d: number) => { buzz(); set('cardio', Math.max(0, Math.min(30, Math.round((v + d) * 10) / 10))); };
  return (
    <View style={{ gap: 24 }}>
      <Heading title="Cardiovascular endurance" sub="The speed they kept on the treadmill." />
      <View style={{ alignItems: 'center', gap: 20 }}>
        <Ring t={v.toFixed(1)} total={20} label={v} sub="km/h" tint={v >= 12 ? '#F5A623' : v >= 8 ? '#1FB67A' : c.btn} decimal edit="Treadmill speed in kilometres an hour" onEdit={(t) => { const n = parseFloat(t); if (!isFinite(n)) return false; set('cardio', Math.max(0, Math.min(30, Math.round(n * 10) / 10))); return true; }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
          <Round big label="Slower" onPress={() => nudge(-0.5)}><Minus size={28} color={c.dark} /></Round>
          <Round big label="Faster" onPress={() => nudge(0.5)}><Plus size={28} color={c.dark} /></Round>
        </View>
        <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 18, color: c.muted }}>Tap the number to type the speed.</Text>
      </View>
    </View>
  );
}

/** Strength: switch between the two lifts, set the weight for 5 reps on a ruler. */
export function StrengthStep({ x, set, bare }: P & { bare?: boolean }) {
  const skip = !!x.strengthSkip;
  const [lift, setLift] = useState<'leg' | 'bench'>('leg');
  const cfg = { leg: { title: 'Leg press', def: 80, max: 400 }, bench: { title: 'Bench press', def: 40, max: 200 } }[lift];
  const val = x[lift] ?? cfg.def;
  return (
    <View style={{ gap: 24 }}>
      {bare ? null : <Heading title="Strength test" sub="Heaviest weight for 5 clean reps." />}
      {skip ? null : (
        <>
          <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 10 }}>
            {(['leg', 'bench'] as const).map((k) => {
              const on = k === lift, t = k === 'leg' ? 'Leg press' : 'Bench press';
              return (
                <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setLift(k)} style={{ flex: 1, minHeight: 72, borderRadius: 20, padding: 12, justifyContent: 'center', backgroundColor: on ? c.white : c.card, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                  <Text style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 17, color: on ? c.dark : c.muted }}>{t}</Text>
                  <Text style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 26, color: on ? c.dark : c.ink }}>{x[k] == null ? 'Not set' : x[k] + ' kg'}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={{ alignItems: 'center' }}>
            <BigNumber title={cfg.title} big={String(val)} unit="kg" hint={'Between 5 and ' + cfg.max + ' kg'} onCommit={(t) => { const n = parseInt(t, 10); if (!isFinite(n) || n < 5 || n > cfg.max) return false; set(lift, n); return true; }} />
          </View>
          <Ruler key={lift} accessibilityLabel={cfg.title + ' in kilograms'} value={val} onChange={(v) => set(lift, Math.round(v / 2.5) * 2.5)} min={5} max={cfg.max} step={2.5} decimals={1} majorEvery={10} markEvery={5} label={(v) => String(Math.round(v))} />
          {bare ? null : <Text style={{ textAlign: 'center', fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>Drag the ruler in 2.5 kg steps, or tap the number to type.</Text>}
        </>
      )}
    </View>
  );
}

const FLEX_LEVELS = [
  { k: 'Poor', d: 'Stops well short of the toes.' },
  { k: 'Moderate', d: 'Reaches towards the toes, not quite there.' },
  { k: 'Good', d: 'Touches the toes with the fingertips.' },
  { k: 'Very good', d: 'Reaches just past the toes.' },
  { k: 'Excellent', d: 'Folds forward and reaches well past the toes.' },
];

/** Flexibility: sit and reach. Drag the bar to the level they reached; the picture above shows how that reach looks. */
export function FlexStep({ x, set, name }: P) {
  const skip = !!x.flexSkip;
  const lv = x.flex ?? 2;
  return (
    <View style={{ gap: 24 }}>
      <Heading title="Flexibility test" sub="Drag the bar to the level they reached." />
      {skip ? null : (
        <>
          <View style={{ alignItems: 'center', gap: 4 }}>
            <FlexFigure level={lv} />
            <Text style={{ fontFamily: font.geist600, fontSize: 24, lineHeight: 30, letterSpacing: -0.6, color: c.ink }}>{FLEX_LEVELS[lv].k}</Text>
            <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted, textAlign: 'center', paddingHorizontal: 20 }}>{FLEX_LEVELS[lv].d}</Text>
          </View>
          <View>
            <StopSlider name="Flexibility level" stops={FLEX_LEVELS.map((l) => l.k)} value={lv} onChange={(i) => set('flex', i)} />
          </View>
        </>
      )}
    </View>
  );
}

/** Breath-hold: a stopwatch. Start when they hold, stop when they let go. The number can also be typed. */
const LUNGS = [
  { from: 60, t: 'Super lungs', col: '#F5A623' },
  { from: 30, t: 'Strong lungs', col: '#1FB67A' },
  { from: 10, t: 'Normal lungs', col: '#2F6BEA' },
];
const lungsFor = (s: number) => LUNGS.find((l) => s >= l.from) ?? null;

export function BreathStep({ x, set, name }: P) {
  const skip = !!x.breathSkip;
  const w = useClock(0, false);
  const shown = w.on || w.s > 0 ? w.s : x.breath ?? 0;
  const tier = lungsFor(shown);
  const stop = () => { w.pause(); buzz(true); if (w.s > 0) set('breath', w.s); };
  return (
    <View style={{ gap: 24 }}>
      <Heading title="Breath-hold test" sub="Start when they hold, stop when they let go." />
      {skip ? null : (
        <View style={{ alignItems: 'center', gap: 20 }}>
          <Ring t={mmss(shown)} total={120} label={shown} sub={tier ? tier.t : w.on ? 'Holding' : 'Ready'} tint={tier ? tier.col : c.btn} edit="Breath-hold seconds" onEdit={(t) => { const n = Math.min(300, parseRun(t)); w.setS(0); set('breath', n); return true; }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
            <Round label="Reset the stopwatch" onPress={() => { w.reset(); set('breath', null); }}><RotateCcw size={20} color={c.ink} /></Round>
            <Round big label={w.on ? 'Stop' : 'Start'} onPress={w.on ? stop : w.start}>{w.on ? <Pause size={28} color={c.dark} fill={c.dark} /> : <Play size={28} color={c.dark} fill={c.dark} />}</Round>
            <View style={{ width: 52 }} />
          </View>
          <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 18, color: c.muted }}>Tap the time to type it.</Text>
        </View>
      )}
    </View>
  );
}
