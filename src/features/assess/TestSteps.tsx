import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { Check, Pause, Play, RotateCcw } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { Ruler } from '@/ui/Ruler';
import { BigNumber, Heading } from './parts';

// The four tests. Each one is done with the client in front of the trainer, so each page does the job: a timer for the step test and the breath-hold, a ruler for the reach,
// and weights with a ruler for the lifts. Every test can also be marked as not done today.

type X = Record<string, any>;
type P = { x: X; set: (k: string, v: any) => void; name: string };
const buzz = (ok = false) => { try { ok ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch { /* no haptics */ } };
const mmss = (s: number) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

function SkipLink({ on, onPress, label }: { on: boolean; onPress: () => void; label: string }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={onPress} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.white : c.surface2 }}>{on ? <Check size={15} color={c.dark} strokeWidth={3} /> : null}</View>
      <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.ink }}>{label}</Text>
    </Pressable>
  );
}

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

function Ring({ t, total, label, sub, tint }: { t: string; total: number; label: number; sub: string; tint?: string }) {
  const R = 96, C = 2 * Math.PI * R, p = Math.max(0, Math.min(1, label / total));
  return (
    <View style={{ width: 232, height: 232, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={232} height={232} style={{ position: 'absolute' }}>
        <Circle cx={116} cy={116} r={R} stroke={c.surface3} strokeWidth={14} fill="none" />
        <Circle cx={116} cy={116} r={R} stroke={tint ?? c.btn} strokeWidth={14} fill="none" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - p)} transform="rotate(-90 116 116)" />
      </Svg>
      <Text style={{ fontFamily: font.geist400, fontSize: 52, lineHeight: 60, letterSpacing: -2, color: c.ink }}>{t}</Text>
      <Text style={{ fontFamily: font.geist600, fontSize: 12.5, lineHeight: 17, letterSpacing: 1.2, color: c.muted }}>{sub.toUpperCase()}</Text>
    </View>
  );
}

const Round = ({ label, onPress, big, children }: { label: string; onPress: () => void; big?: boolean; children: React.ReactNode }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ width: big ? 72 : 52, height: big ? 72 : 52, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: big ? c.white : c.surface2, transform: [{ scale: pressed ? 0.94 : 1 }] })}>{children}</Pressable>
);

/** Cardio: step for 3 minutes on a timer, rest for one, then read the heart rate off a ruler. */
export function CardioStep({ x, set, name }: P) {
  const skip = !!x.cardioSkip;
  const [phase, setPhase] = useState<'step' | 'rest' | 'rate'>(x.cardio ? 'rate' : 'step');
  const step = useClock(180, true, () => { setPhase('rest'); });
  const rest = useClock(60, true, () => { setPhase('rate'); });
  const c0 = phase === 'step' ? step : rest;
  return (
    <View style={{ gap: 24 }}>
      <Heading title="Cardio test" sub={'Ask ' + name + ' to step on and off a bench for 3 minutes. Then rest for one minute and take the heart rate.'} />
      {skip ? null : (
        <>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['step', 'rest', 'rate'] as const).map((p, i) => (
              <View key={p} style={{ flex: 1, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: phase === p ? c.white : c.surface2 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: phase === p ? c.dark : c.muted }}>{i + 1 + '. ' + (p === 'step' ? 'Step' : p === 'rest' ? 'Rest' : 'Heart rate')}</Text>
              </View>
            ))}
          </View>
          {phase === 'rate' ? (
            <View style={{ gap: 24 }}>
              <View style={{ alignItems: 'center' }}>
                <BigNumber title="Heart rate" big={String(x.cardio ?? 90)} unit="bpm" hint="Between 40 and 220 bpm" onCommit={(t) => { const n = parseInt(t, 10); if (!isFinite(n) || n < 40 || n > 220) return false; set('cardio', n); return true; }} />
              </View>
              <Ruler accessibilityLabel="Heart rate in beats a minute" value={x.cardio ?? 90} onChange={(v) => set('cardio', Math.round(v))} min={40} max={220} step={1} majorEvery={10} markEvery={5} label={(v) => String(Math.round(v))} />
              <Text style={{ textAlign: 'center', fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>Count the pulse for 15 seconds and multiply by 4, or read it off a watch.</Text>
            </View>
          ) : (
            <View style={{ alignItems: 'center', gap: 20 }}>
              <Ring t={mmss(c0.s)} total={phase === 'step' ? 180 : 60} label={c0.s} sub={phase === 'step' ? 'Keep stepping' : 'Rest, stay still'} />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
                <Round label="Reset the timer" onPress={c0.reset}><RotateCcw size={20} color={c.ink} /></Round>
                <Round big label={c0.on ? 'Pause' : 'Start'} onPress={c0.on ? c0.pause : c0.start}>{c0.on ? <Pause size={28} color={c.dark} fill={c.dark} /> : <Play size={28} color={c.dark} fill={c.dark} />}</Round>
                <Pressable accessibilityRole="button" accessibilityLabel="Skip the timer" onPress={() => { c0.pause(); setPhase(phase === 'step' ? 'rest' : 'rate'); }} style={{ minHeight: 52, justifyContent: 'center', paddingHorizontal: 8 }}><Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.muted }}>Skip</Text></Pressable>
              </View>
            </View>
          )}
        </>
      )}
      <SkipLink on={skip} onPress={() => set('cardioSkip', !skip)} label="Not done today" />
    </View>
  );
}

/** Strength: switch between the two lifts, set the weight for 5 reps on a ruler. */
export function StrengthStep({ x, set, name }: P) {
  const skip = !!x.strengthSkip;
  const [lift, setLift] = useState<'leg' | 'bench'>('leg');
  const cfg = { leg: { title: 'Leg press', def: 80, max: 400 }, bench: { title: 'Bench press', def: 40, max: 200 } }[lift];
  const val = x[lift] ?? cfg.def;
  return (
    <View style={{ gap: 24 }}>
      <Heading title="Strength test" sub={'The heaviest weight ' + name + ' can lift for 5 clean reps. Start light and add weight between sets.'} />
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
          <Text style={{ textAlign: 'center', fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>Drag the ruler in 2.5 kg steps, or tap the number to type.</Text>
        </>
      )}
      <SkipLink on={skip} onPress={() => set('strengthSkip', !skip)} label="Not done today" />
    </View>
  );
}

/** Flexibility: sit and reach. A picture of the reach against the toe line, and a ruler for the centimetres. */
export function FlexStep({ x, set, name }: P) {
  const skip = !!x.flexSkip;
  const v = x.flex ?? 0;
  const pct = Math.min(1, v / 40);
  return (
    <View style={{ gap: 24 }}>
      <Heading title="Flexibility test" sub={'Sit and reach. Measure how far ' + name + '’s fingertips go past the toes, in centimetres. Enter 0 if they stop at the toes.'} />
      {skip ? null : (
        <>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ height: 84, borderRadius: 20, backgroundColor: c.surface2, justifyContent: 'center', paddingHorizontal: 20 }}>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: c.surface3 }}>
              <View style={{ position: 'absolute', left: 0, top: -9, width: 2, height: 24, backgroundColor: c.muted }} />
              <View style={{ width: pct * 100 + '%', height: 6, borderRadius: 3, backgroundColor: c.btn }} />
              <View style={{ position: 'absolute', left: pct * 100 + '%', top: -7, marginLeft: -10, width: 20, height: 20, borderRadius: 10, backgroundColor: c.white, borderWidth: 3, borderColor: c.btn }} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 14 }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 17, color: c.muted }}>Toes</Text>
              <Text style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 17, color: c.muted }}>40 cm past</Text>
            </View>
          </View>
          <View style={{ alignItems: 'center' }}>
            <BigNumber title="Reach" big={String(v)} unit="cm" hint="Between 0 and 60 cm" onCommit={(t) => { const n = parseInt(t, 10); if (!isFinite(n) || n < 0 || n > 60) return false; set('flex', n); return true; }} />
          </View>
          <Ruler accessibilityLabel="Reach in centimetres" value={v} onChange={(val) => set('flex', Math.round(val))} min={0} max={60} step={1} majorEvery={10} markEvery={5} label={(val) => String(Math.round(val))} />
        </>
      )}
      <SkipLink on={skip} onPress={() => set('flexSkip', !skip)} label="Not done today" />
    </View>
  );
}

/** Breath-hold: a stopwatch. Start when they hold, stop when they let go. The number can also be typed. */
export function BreathStep({ x, set, name }: P) {
  const skip = !!x.breathSkip;
  const w = useClock(0, false);
  const stop = () => { w.pause(); buzz(true); if (w.s > 0) set('breath', w.s); };
  return (
    <View style={{ gap: 24 }}>
      <Heading title="Breath-hold test" sub={'Ask ' + name + ' to breathe in fully and hold. Start the timer when they hold and stop it when they let go.'} />
      {skip ? null : (
        <>
          <View style={{ alignItems: 'center', gap: 20 }}>
            <Ring t={mmss(w.s)} total={120} label={w.s} sub={w.on ? 'Holding' : x.breath ? 'Saved ' + x.breath + ' s' : 'Ready'} tint={w.on ? c.accent : c.btn} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20 }}>
              <Round label="Reset the stopwatch" onPress={() => { w.reset(); }}><RotateCcw size={20} color={c.ink} /></Round>
              <Round big label={w.on ? 'Stop' : 'Start'} onPress={w.on ? stop : w.start}>{w.on ? <Pause size={28} color={c.dark} fill={c.dark} /> : <Play size={28} color={c.dark} fill={c.dark} />}</Round>
              <View style={{ width: 52 }} />
            </View>
          </View>
          <View style={{ alignItems: 'center' }}>
            <BigNumber title="Breath-hold" big={String(x.breath ?? 0)} unit="seconds" hint="Between 5 and 300 seconds" onCommit={(t) => { const n = parseInt(t, 10); if (!isFinite(n) || n < 5 || n > 300) return false; set('breath', n); w.setS(n); return true; }} />
          </View>
        </>
      )}
      <SkipLink on={skip} onPress={() => set('breathSkip', !skip)} label="Could not do it" />
    </View>
  );
}
