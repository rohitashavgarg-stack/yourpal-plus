import React, { useRef, useState } from 'react';
import { haptic } from '@/ui/haptic';
import { Pressable, Text, TextInput, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { BarChart3, Minus, Plus, Trash2 } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import type { Exercise, SetRow } from '@/mock/data';
import { SetVariant } from '@/state/store';
import { Button, Txt } from '@/ui/primitives';
import { Sheet } from '@/ui/Overlays';

// Limits to confirm (spec): weight 0 to 500 kg in 2.5 steps, reps 1 to 100, rest 15s to 10:00, time up to 10 minutes.
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
export const fmtRest = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const repsLimit = (e: Exercise) => (e.type === 'Timed' ? [5, 600] : [1, 100]);

type P = { ex: Exercise; onChange: (sets: SetRow[]) => void };

const head = { fontFamily: font.geist600, fontSize: 12, lineHeight: 16, letterSpacing: 1.2, color: c.muted, textAlign: 'center' as const };
const valText = { fontFamily: font.outfit600, fontSize: 17, lineHeight: 24, color: c.ink, textAlign: 'center' as const };

function RoundBtn({ onPress, children, label, hold, plain }: { onPress: () => void; children: React.ReactNode; label: string; hold?: boolean; plain?: boolean }) {
  const t = useRef<ReturnType<typeof setInterval> | null>(null);
  const stop = () => {
    if (t.current) clearInterval(t.current);
    t.current = null;
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => { haptic.pick(); onPress(); }}
      onLongPress={hold ? () => { stop(); t.current = setInterval(() => { haptic.pick(); onPress(); }, 120); } : undefined}
      onPressOut={stop}
      hitSlop={plain ? 8 : 6} style={{ width: plain ? 26 : 32, height: 32, borderRadius: 16, backgroundColor: plain ? 'transparent' : '#3A4252', alignItems: 'center', justifyContent: 'center' }}
    >
      {children}
    </Pressable>
  );
}

const CARD = { borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.06)', paddingHorizontal: 2, paddingVertical: 6 } as const;
function Stepper({ value, onChange, step, lo, hi, unit, label, roomy, stretch, tight, card }: { card?: boolean; value: number; onChange: (n: number) => void; step: number; lo: number; hi: number; unit?: string; label: string; roomy?: boolean; stretch?: boolean; tight?: boolean }) {
  const set = (d: number) => onChange(clamp(Math.round((value + d) / step) * step, lo, hi));
  // stretch: the buttons sit at the two ends of the row and the value is centred between them (a set with only one number)
  if (stretch)
    return (
      <View style={[{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }, card ? CARD : null]}>
        <RoundBtn plain={card} label={`Less ${label}`} onPress={() => set(-step)} hold><Minus size={16} color={c.ink} /></RoundBtn>
        <Text numberOfLines={1} style={[valText, { flex: 1 }]}>{value}{unit ?? ''}</Text>
        <RoundBtn plain={card} label={`More ${label}`} onPress={() => set(step)} hold><Plus size={16} color={c.ink} /></RoundBtn>
      </View>
    );
  // roomy: the stepper has a fixed width and the plus button stays in its place; a longer value grows towards the minus button
  if (roomy)
    return (
      <View style={{ flex: 1, alignItems: card ? 'stretch' : 'center' }}>
        <View style={card ? { ...CARD, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' } : { width: tight ? 122 : 138, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
          <RoundBtn plain={card} label={`Less ${label}`} onPress={() => set(-step)} hold><Minus size={16} color={c.ink} /></RoundBtn>
          <Text numberOfLines={1} style={[valText, card ? { flex: 1 } : { minWidth: tight ? 46 : 62, flexShrink: 0 }]}>{value}{unit ?? ''}</Text>
          <RoundBtn plain={card} label={`More ${label}`} onPress={() => set(step)} hold><Plus size={16} color={c.ink} /></RoundBtn>
        </View>
      </View>
    );
  return (
    <View style={[{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 }, card ? CARD : null]}>
      <RoundBtn plain={card} label={`Less ${label}`} onPress={() => set(-step)} hold><Minus size={16} color={c.ink} /></RoundBtn>
      <Text style={[valText, { minWidth: 50 }]}>{value}{unit ?? ''}</Text>
      <RoundBtn plain={card} label={`More ${label}`} onPress={() => set(step)} hold><Plus size={16} color={c.ink} /></RoundBtn>
    </View>
  );
}

function EditCell({ value, onCommit, display, flex = 1, onFocusRequest, quiet }: { value: number; onCommit: (n: number) => void; display: string; flex?: number; onFocusRequest?: () => void; quiet?: boolean }) {
  const [edit, setEdit] = useState(false);
  const [txt, setTxt] = useState(String(value));
  if (edit && !onFocusRequest)
    return (
      <TextInput
        autoFocus
        keyboardType="decimal-pad"
        value={txt}
        onChangeText={setTxt}
        onBlur={() => { setEdit(false); const n = parseFloat(txt); if (!isNaN(n)) onCommit(n); }}
        onSubmitEditing={() => { setEdit(false); const n = parseFloat(txt); if (!isNaN(n)) onCommit(n); }}
        style={[valText, { flex, height: 44, borderRadius: 12, backgroundColor: c.accentFill }]}
      />
    );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={display}
      onPress={() => { if (onFocusRequest) onFocusRequest(); else { setTxt(String(value)); setEdit(true); } }}
      style={{ flex, height: quiet ? 34 : 42, marginHorizontal: 4, marginVertical: quiet ? 8 : 4, borderRadius: 13, backgroundColor: quiet ? 'rgba(255,255,255,0.07)' : '#3A4252', alignItems: 'center', justifyContent: 'center' }}
    >
      <Text style={quiet ? [valText, { fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }] : [valText, { color: c.white }]}>{display}</Text>
    </Pressable>
  );
}

const cols = (e: Exercise) => (e.type === 'Weighted' ? ['SET', 'KG', 'REPS', 'REST'] : e.type === 'Bodyweight' ? ['SET', 'REPS', 'REST'] : ['SET', 'TIME', 'REST']);

function Table({ ex, onChange, onCell }: P & { onCell?: (i: number, f: 'w' | 'r' | 'rest') => void }) {
  const upd = (i: number, k: keyof SetRow, v: number) => onChange(ex.sets.map((s, j) => (j === i ? { ...s, [k]: v } : s)));
  const [lo, hi] = repsLimit(ex);
  return (
    <View>
      <View style={{ flexDirection: 'row', paddingBottom: 4 }}>
        {cols(ex).map((h) => <Text key={h} style={[head, { flex: h === 'REST' ? 0.75 : h === 'SET' ? 0.6 : 1 }, h === 'REST' ? { opacity: 0.6 } : null]}>{h}</Text>)}
      </View>
      {ex.sets.map((s, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
          <Text style={[valText, { flex: 0.6, color: c.muted }]}>{i + 1}</Text>
          {ex.type === 'Weighted' ? <EditCell value={s.w} display={`${s.w}`} onCommit={(n) => upd(i, 'w', clamp(n, 0, 500))} onFocusRequest={onCell ? () => onCell(i, 'w') : undefined} /> : null}
          <EditCell value={s.r} display={ex.type === 'Timed' ? `${s.r}s` : `${s.r}x`} onCommit={(n) => upd(i, 'r', clamp(n, lo, hi))} onFocusRequest={onCell ? () => onCell(i, 'r') : undefined} />
          <EditCell quiet flex={0.75} value={s.rest} display={fmtRest(s.rest)} onCommit={(n) => upd(i, 'rest', clamp(n, 15, 600))} onFocusRequest={onCell ? () => onCell(i, 'rest') : undefined} />
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Stats" style={{ flex: 1, height: 44, borderRadius: 22, backgroundColor: c.surface2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <BarChart3 size={16} color={c.ink} />
          <Text style={{ fontFamily: font.geist600, fontSize: 14, color: c.ink }}>Stats</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Add set" onPress={() => onChange([...ex.sets, ex.sets[ex.sets.length - 1] ?? { w: 0, r: 10, rest: 60 }])} style={{ flex: 1, height: 44, borderRadius: 22, backgroundColor: c.surface2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Plus size={16} color={c.ink} />
          <Text style={{ fontFamily: font.geist600, fontSize: 14, color: c.ink }}>Add set</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** The sets table with a stepper for every number (kg, reps or time), one rest stepper for all sets, and Add set. */
export function Stepped({ ex, onChange, hideRest, km }: P & { hideRest?: boolean; km?: boolean }) {
  const kmOn = !!km && ex.type === 'Timed'; // a duration based set can also have a distance: the kg slot of the set holds the km, and zero means none
  const upd = (i: number, k: keyof SetRow, v: number) => onChange(ex.sets.map((s, j) => (j === i ? { ...s, [k]: v } : s)));
  const [lo, hi] = repsLimit(ex);
  const rest = ex.sets[0]?.rest ?? 60;
  const [drag, setDrag] = useState<number | null>(null);
  return (
    <View>
      <View style={{ flexDirection: 'row', paddingBottom: 6, paddingRight: 8 }}>
        <Text style={[head, { width: 36 }]}>SET</Text>
        {ex.type === 'Weighted' ? <Text style={[head, { flex: 1 }]}>KG</Text> : null}
        <Text style={[head, { flex: 1 }]}>{ex.type === 'Timed' ? 'TIME' : 'REPS'}</Text>
        {kmOn ? <Text style={[head, { flex: 1 }]}>KM</Text> : null}
        {ex.sets.length > 1 ? <View style={{ width: 38 }} /> : null}
      </View>
      {ex.sets.map((s, i) => (
        <ReanimatedSwipeable
          key={i}
          containerStyle={{ overflow: 'hidden' }}
          overshootRight={false}
          onSwipeableOpenStartDrag={() => setDrag(i)}
          onSwipeableClose={() => setDrag(null)}
          renderRightActions={() => drag !== i ? <View style={{ width: 0 }} /> : (
            <Pressable accessibilityRole="button" accessibilityLabel={`Delete set ${i + 1}`} onPress={() => onChange(ex.sets.filter((_, j) => j !== i))} style={{ width: 80, backgroundColor: c.red, alignItems: 'center', justifyContent: 'center', borderRadius: 14 }}>
              <Trash2 size={20} color="#fff" />
            </Pressable>
          )}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, marginTop: 8, paddingRight: 4, gap: 4 }}>
            <Text style={[valText, { width: 36, color: c.muted }]}>{i + 1}</Text>
            {ex.type === 'Weighted' ? <Stepper card roomy tight={ex.sets.length > 1} label="weight" value={s.w} onChange={(n) => upd(i, 'w', n)} step={2.5} lo={0} hi={500} /> : null}
            <Stepper card roomy={ex.type === 'Weighted' || kmOn} tight={ex.sets.length > 1} stretch={ex.type !== 'Weighted' && !kmOn} label={ex.type === 'Timed' ? 'time' : 'reps'} value={s.r} onChange={(n) => upd(i, 'r', n)} step={ex.type === 'Timed' ? 5 : 1} lo={lo} hi={hi} unit={ex.type === 'Timed' ? 's' : ''} />
            {kmOn ? <Stepper card roomy tight={ex.sets.length > 1} label="distance" value={s.w} onChange={(n) => upd(i, 'w', n)} step={0.5} lo={0} hi={100} unit=" km" /> : null}
            {/* remove this set: a button on its row, so no swipe is needed. A plan keeps at least one set. */}
            {ex.sets.length > 1 ? (
              <Pressable accessibilityRole="button" accessibilityLabel={`Remove set ${i + 1}`} onPress={() => onChange(ex.sets.filter((_, j) => j !== i))} hitSlop={4} style={{ width: 38, height: 52, alignItems: 'center', justifyContent: 'center' }}>
                <Trash2 size={18} color={c.muted} />
              </Pressable>
            ) : null}
          </View>
        </ReanimatedSwipeable>
      ))}
      {/* the rest stepper sits in the same column as the last stepper of the set rows, so all the plus buttons line up */}
      {hideRest ? <View style={{ height: 12 }} /> : <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingRight: 8 }}>
        {ex.type === 'Weighted' ? (
          <>
            <Txt variant="sub" style={{ position: 'absolute', left: 0, fontSize: 13 }}>Rest between sets</Txt>
            <View style={{ width: 36 }} />
            <View style={{ flex: 1 }} />
          </>
        ) : (
          <Txt variant="sub" style={{ flex: 1, fontSize: 13 }}>Rest between sets</Txt>
        )}
        <View style={ex.type === 'Weighted' ? { flex: 1 } : { width: 138 }}>
          <Stepper roomy label="rest" value={rest} unit=" sec" onChange={(n) => onChange(ex.sets.map((s) => ({ ...s, rest: n })))} step={15} lo={15} hi={600} />
        </View>
      </View>}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Button label="Add set" kind="dark" height={44} flex onPress={() => onChange([...ex.sets, ex.sets[ex.sets.length - 1] ?? { w: 0, r: 10, rest: 60 }])} />
      </View>
    </View>
  );
}

function Keypad({ ex, onChange, onSaving }: P & { onSaving: () => void }) {
  const [cell, setCell] = useState<{ i: number; f: 'w' | 'r' | 'rest' } | null>(null);
  const [buf, setBuf] = useState('');
  const key = cell ? (cell.f === 'rest' ? 'rest' : cell.f) : 'w';
  const [lo, hi] = repsLimit(ex);
  const lim = cell?.f === 'w' ? [0, 500] : cell?.f === 'rest' ? [15, 600] : [lo, hi];
  const apply = (v: number, all?: boolean) => {
    if (!cell) return;
    const n = clamp(v, lim[0], lim[1]);
    onChange(ex.sets.map((s, j) => (all || j === cell.i ? { ...s, [key]: n } : s)));
    setBuf(String(n));
    onSaving();
  };
  const press = (k: string) => {
    if (!cell) return;
    const nb = k === '<' ? buf.slice(0, -1) : k === '.' ? (buf.includes('.') ? buf : buf + '.') : buf + k;
    setBuf(nb);
    const n = parseFloat(nb);
    if (!isNaN(n)) apply(n);
  };
  const cur = cell ? ex.sets[cell.i][key] : 0;
  const first = ex.sets[0]?.[key];
  const label = cell?.f === 'w' ? 'weight' : cell?.f === 'r' ? (ex.type === 'Timed' ? 'time' : 'reps') : 'rest';
  return (
    <>
      <Table ex={ex} onChange={onChange} onCell={(i, f) => { setCell({ i, f }); setBuf(String(ex.sets[i][f === 'w' ? 'w' : f === 'r' ? 'r' : 'rest'])); }} />
      <Sheet visible={!!cell} onClose={() => setCell(null)}>
        {cell ? (
          <View style={{ paddingHorizontal: 16, gap: 12, paddingBottom: 8 }}>
            <Txt variant="h1">Set {cell.i + 1}, {label}</Txt>
            <Text style={{ fontFamily: font.outfit600, fontSize: 40, lineHeight: 48, color: c.ink }}>{cur}{cell.f === 'w' ? ' kg' : ''}</Text>
            {ex.last ? <Txt variant="sub" style={{ fontSize: 13 }}>{ex.last}</Txt> : null}
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {cell.f === 'w' ? [1, 2.5, 5].map((d) => (
                <Button key={d} label={`+${d}`} kind="dark" height={40} onPress={() => apply(cur + d)} />
              )) : null}
              <Button label="Same as set 1" kind="dark" height={40} onPress={() => apply(first)} />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '<'].map((k) => (
                <Pressable key={k} accessibilityRole="button" accessibilityLabel={k === '<' ? 'Delete' : k} onPress={() => press(k)} style={{ width: '31.5%', height: 52, borderRadius: 16, backgroundColor: c.fill, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={valText}>{k === '<' ? '⌫' : k}</Text>
                </Pressable>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Button label="Apply to all sets" kind="dark" flex onPress={() => apply(cur, true)} />
              <Button label="Done" flex onPress={() => setCell(null)} />
            </View>
          </View>
        ) : null}
      </Sheet>
    </>
  );
}

function Quick({ ex, onChange }: P) {
  const [lo, hi] = repsLimit(ex);
  const n = ex.sets.length;
  const r = ex.sets[0]?.r ?? 10;
  const w = ex.sets[0]?.w ?? 0;
  const fill = (cnt: number, reps: number, kg: number) =>
    onChange(Array.from({ length: cnt }, (_, i) => ({ w: kg, r: reps, rest: ex.sets[i]?.rest ?? ex.sets[0]?.rest ?? 60 })));
  const lab = { fontFamily: font.geist600, fontSize: 11, lineHeight: 14, letterSpacing: 1.2, color: c.muted, textAlign: 'center' as const };
  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 6, paddingBottom: 8 }}>
        <View style={{ flex: 1 }}><Text style={lab}>SETS</Text><Stepper label="sets" value={n} step={1} lo={1} hi={10} onChange={(v) => fill(v, r, w)} /></View>
        <View style={{ flex: 1 }}><Text style={lab}>{ex.type === 'Timed' ? 'TIME' : 'REPS'}</Text><Stepper label="reps" value={r} step={ex.type === 'Timed' ? 5 : 1} lo={lo} hi={hi} onChange={(v) => fill(n, v, w)} /></View>
        {ex.type === 'Weighted' ? <View style={{ flex: 1 }}><Text style={lab}>KG</Text><Stepper label="weight" value={w} step={2.5} lo={0} hi={500} onChange={(v) => fill(n, r, v)} /></View> : null}
      </View>
      <Table ex={ex} onChange={onChange} />
    </View>
  );
}

export function SetEntry({ ex, onChange, variant, onSaving }: P & { variant: SetVariant; onSaving: () => void }) {
  const wrap = (s: SetRow[]) => { onSaving(); onChange(s); };
  if (variant === 'table') return <Table ex={ex} onChange={wrap} />;
  if (variant === 'keypad') return <Keypad ex={ex} onChange={wrap} onSaving={onSaving} />;
  if (variant === 'quick') return <Quick ex={ex} onChange={wrap} />;
  return <Stepped ex={ex} onChange={wrap} />;
}
