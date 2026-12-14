import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { CalendarCheck, Dumbbell, Scale, Utensils } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { CardEdge } from '@/ui/Glass';
import { Button } from '@/ui/primitives';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { onKcalTarget, WEEK_TARGET } from '@/mock/memberStory';
import type { Story } from '@/mock/memberStory';
import type { Member } from '@/mock/data';

// The fitness score on a member's Overview (demo panel "Top card": Fitness score). One number from 0 to 100 for the trainer, built from four parts the trainer can check:
// consistency 40%, strength 20%, body 20% and nutrition 20%. Every part comes from data the app already holds, so the score is never a black box.
const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));
const SLIP = '#F2C14E'; // the yellow of the On track card: a part that needs a push (amber stays for warnings)

export function fitnessFor(m: Member, st: Story) {
  const planned = Math.max(1, st.planned || WEEK_TARGET);
  const done4 = st.workoutsWeeks.slice(0, 4).reduce((a, b) => a + b, 0);
  const plan4 = planned * Math.min(4, st.workoutsWeeks.slice(0, 4).length || 4);
  const consistency = clamp(Math.round((done4 / plan4) * 100));
  const gains = st.lifts.filter((l) => l.pts.length > 1).map((l) => l.pts[l.pts.length - 1] / Math.max(1, l.pts[0]) - 1);
  const gain = gains.length ? gains.reduce((a, b) => a + b, 0) / gains.length : 0;
  const strength = clamp(Math.round(55 + gain * 100 * 1.2), 25, 98);
  const body = clamp(Math.round(75 + st.paceDelta * 100 * 1.6), 20, 98);
  const onDays = st.kcal.filter(onKcalTarget).length;
  const nutrition = clamp(Math.round((onDays / Math.max(1, st.kcal.length)) * 100));
  const score = Math.round(consistency * 0.4 + strength * 0.2 + body * 0.2 + nutrition * 0.2);
  return { score, consistency, strength, body, nutrition, done4, plan4, onDays, days: st.kcal.length };
}

const tone = (n: number) => (n >= 70 ? c.good : SLIP);
const word = (n: number) => (n >= 75 ? 'Strong' : n >= 60 ? 'On pace' : 'Needs a push');

function Ticks({ score }: { score: number }) {
  const n = 60, cx = 156, cy = 156, r = 140;
  const on = Math.round((n * score) / 100);
  return (
    <Svg width="100%" height={168} viewBox="0 0 312 168" accessibilityLabel={'Fitness score ' + score + ' out of 100'}>
      {Array.from({ length: n }, (_, i) => {
        const a = Math.PI + (Math.PI * i) / (n - 1);
        const l = i % 5 === 0 ? 16 : 11;
        return <Line key={i} x1={cx + r * Math.cos(a)} y1={cy + r * Math.sin(a)} x2={cx + (r - l) * Math.cos(a)} y2={cy + (r - l) * Math.sin(a)} stroke={i < on ? c.good : c.surface3} strokeWidth={3} strokeLinecap="round" />;
      })}
    </Svg>
  );
}

function Part({ label, value }: { label: string; value: number }) {
  return (
    <View accessible accessibilityLabel={label + ' ' + value + ' out of 100'} style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, color: c.muted }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <Text style={{ fontFamily: font.geist400, fontSize: 16, lineHeight: 22, color: c.ink }}>{value}</Text>
        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: tone(value) }} />
      </View>
    </View>
  );
}

function Driver({ icon: Icon, title, line, big, note, noteColor }: { icon: typeof Scale; title: string; line: string; big: string; note: string; noteColor: string }) {
  return (
    <View accessible accessibilityLabel={title + ', ' + line + ', ' + big + ', ' + note} style={{ marginTop: 8, minHeight: 64, borderRadius: 18, backgroundColor: c.card, paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12, overflow: 'hidden' }}>
      <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c.surface3, alignItems: 'center', justifyContent: 'center' }}><Icon size={18} color={c.muted} /></View>
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.ink }}>{title}</Text>
        <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{line}</Text>
      </View>
      <View style={{ alignItems: 'flex-end', maxWidth: 140 }}>
        <Text style={{ fontFamily: font.geist400, fontSize: 20, lineHeight: 26, color: c.ink }}>{big}</Text>
        <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 17, color: noteColor }}>{note}</Text>
      </View>
      <CardEdge radius={18} />
    </View>
  );
}

export function FitnessScore({ m, story }: { m: Member; story: Story }) {
  const [open, setOpen] = useState(false);
  const f = fitnessFor(m, story);
  const lift = story.lifts[0];
  const w = story.weight;
  const lost = Math.abs(w.start - w.now);
  const behind = story.paceDelta < -0.03;
  return (
    <View>
      <View style={{ borderRadius: 24, backgroundColor: c.card, paddingTop: 18, paddingHorizontal: 14, paddingBottom: 14, overflow: 'hidden' }}>
        <Ticks score={f.score} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 84, alignItems: 'center' }}>
          <Text style={{ fontFamily: font.geist400, fontSize: 52, lineHeight: 62, letterSpacing: -2, color: c.ink }}>{f.score}</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{word(f.score)}</Text>
        </View>
        <View style={{ alignItems: 'center', marginTop: 4, gap: 2 }}>
          <Text accessibilityRole="header" style={{ fontFamily: font.geist500, fontSize: 11, lineHeight: 16, letterSpacing: 2.4, color: c.muted }}>FITNESS SCORE</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, color: c.muted }}>From the last 4 weeks</Text>
        </View>
        <View style={{ height: 1, backgroundColor: c.hair, marginTop: 14, marginBottom: 12, marginHorizontal: 4 }} />
        <View style={{ flexDirection: 'row' }}>
          <Part label="Consistency" value={f.consistency} />
          <Part label="Strength" value={f.strength} />
          <Part label="Body" value={f.body} />
          <Part label="Nutrition" value={f.nutrition} />
        </View>
        <View style={{ marginTop: 14 }}><Button label="See what is driving it" kind="dark" height={44} onPress={() => setOpen(true)} /></View>
        <CardEdge radius={24} />
      </View>

      <Sheet visible={open} onClose={() => setOpen(false)}>
        <SheetTitle title="What is driving the score" sub={'Fitness score ' + f.score + ' for ' + m.name.split(' ')[0]} onClose={() => setOpen(false)} />
        <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
          <View style={{ marginTop: 4 }}>
          <Driver icon={CalendarCheck} title="Sessions done" line={'Last 4 weeks, ' + f.done4 + ' of ' + f.plan4 + ' planned'} big={f.consistency + '%'} note={f.consistency >= 70 ? 'On plan' : 'Needs a push'} noteColor={tone(f.consistency)} />
          {lift ? <Driver icon={Dumbbell} title={lift.n} line={lift.reps + (lift.reps === 1 ? ' rep' : ' reps') + ', ' + lift.day} big={lift.kg + ' kg'} note={lift.isNew ? 'New best' : 'Holding'} noteColor={lift.isNew ? c.good : c.muted} /> : null}
          <Driver icon={Scale} title="Weight" line={'Goal ' + w.aim + ' kg'} big={w.now + ' kg'} note={behind ? 'Behind the pace' : lost > 0 ? lost.toFixed(1) + ' kg moved' : 'On the pace'} noteColor={behind ? SLIP : c.good} />
          <Driver icon={Utensils} title="Calories" line="Last 7 days against 1,800 kcal" big={f.onDays + ' of ' + f.days} note={f.onDays >= 5 ? 'On target' : 'Off target'} noteColor={f.onDays >= 5 ? c.good : c.muted} />
          </View>
          <Text style={{ marginTop: 16, fontFamily: font.geist400, fontSize: 12, lineHeight: 18, color: c.muted, textAlign: 'center' }}>Only you and Coach Vikram see this score.</Text>
        </ScrollView>
      </Sheet>
    </View>
  );
}
