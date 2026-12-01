import React from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Check } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import type { Answers } from './flow';

// The page after Finish: the assessment is saved, what went in, and what happens next.

const Stat = ({ label, value }: { label: string; value: string }) => (
  <View style={{ flexBasis: '47%', flexGrow: 1, borderRadius: 20, padding: 16, gap: 4, backgroundColor: c.surface2 }}>
    <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{label}</Text>
    <Text style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 26, color: c.ink }}>{value}</Text>
  </View>
);

export function CompletedStep({ a, name, number, answered, total }: { a: Answers; name: string; number: number; answered: number; total: number }) {
  const x = a.x;
  const tests = [x.cardio != null && !x.cardioSkip, (x.leg != null || x.bench != null) && !x.strengthSkip, x.flex != null && !x.flexSkip, x.breath != null && !x.breathSkip].filter(Boolean).length;
  const ms = Object.values(a.measures).filter((v) => v != null).length;
  const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const missing = total - answered;
  return (
    <Animated.View entering={FadeIn.duration(180)} style={{ gap: 28, paddingTop: 24 }}>
      <View style={{ alignItems: 'center', gap: 14 }}>
        <View style={{ width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: c.white }}><Check size={44} color={c.dark} strokeWidth={3} /></View>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink, textAlign: 'center' }}>{'Assessment ' + number + ' is saved'}</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted, textAlign: 'center' }}>{name + '’s numbers are on the profile from ' + date + '.'}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <Stat label="Weight" value={a.weightKg + ' kg'} />
        <Stat label="Body fat" value={a.fatNotSure ? 'Not sure' : a.bodyFat == null ? 'Not entered' : a.bodyFat + '%'} />
        <Stat label="Measurements" value={ms + ' of 6'} />
        <Stat label="Tests done" value={tests + ' of 4'} />
      </View>
      <View style={{ borderRadius: 20, padding: 16, gap: 6, backgroundColor: missing ? c.amberFill : c.surface2 }}>
        <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 22, color: missing ? c.amber : c.ink }}>{missing ? missing + (missing === 1 ? ' answer is' : ' answers are') + ' still missing' : 'Every answer is in'}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{missing ? 'Open the assessment later to add ' + (missing === 1 ? 'it' : 'them') + '. The plan can start without.' : 'Next, build ' + name + '’s plan from these numbers. Aim to assess again in ' + (x.nextDays ?? 56) + ' days.'}</Text>
      </View>
    </Animated.View>
  );
}
