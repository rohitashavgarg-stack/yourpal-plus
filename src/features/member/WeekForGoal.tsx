import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Moon } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import type { Member } from '@/mock/data';
import { dayLogFor } from '@/components/DailyLog';

const AMBER = '#E8A33D';
const DAYS = 'MTWTFSS';
const SIZE = 40;
const OUT = 4;
const IN = 4;
const GAP = 3;

function Ring({ r, w, frac, col, track, dash }: { r: number; w: number; frac: number; col: string; track: string; dash?: boolean }) {
  const C = 2 * Math.PI * r;
  return (
    <>
      <Circle cx={SIZE / 2} cy={SIZE / 2} r={r} stroke={dash ? c.surface3 : track} strokeWidth={w} fill="none" strokeDasharray={dash ? '2 3' : undefined} opacity={dash ? 0.7 : 1} />
      {frac > 0 ? <Circle cx={SIZE / 2} cy={SIZE / 2} r={r} stroke={col} strokeWidth={w} fill="none" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(1, frac))} /> : null}
    </>
  );
}

// This week for the goal: seven doughnuts, one a day, that show the two things the plan asks for together.
// The outer ring is the meals logged that day (of 4), the inner ring is the workout (full when logged, half when partly logged). A moon in the middle marks a rest day.
export function WeekForGoal({ m, todayI, weekDone, planned }: { m: Member; todayI: number; weekDone: number; planned: number }) {
  const logs = DAYS.split('').map((_, i) => (i <= todayI ? dayLogFor(m, todayI - i) : null));
  const finished = logs.slice(0, todayI);
  const mealsLogged = finished.reduce((a, l) => a + (l ? l.mealsDone : 0), 0);
  const rOut = (SIZE - OUT) / 2;
  const rIn = rOut - OUT / 2 - GAP - IN / 2;
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <Text style={{ flexShrink: 1, fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.ink }}>{weekDone + ' of ' + planned + ' workouts'}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 16, color: c.muted }}>{finished.length > 0 ? mealsLogged + ' of ' + finished.length * 4 + ' meals logged' : 'Week starts today'}</Text>
      </View>
      <View accessible accessibilityRole="image" accessibilityLabel={'This week: ' + logs.map((l, i) => DAYS[i] + (l ? ', meals ' + l.mealsDone + ' of 4, workout ' + l.workout.state : ', to come')).join('; ')} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {logs.map((l, i) => {
          const today = i === todayI;
          const w = l?.workout.state;
          const meals = l ? l.mealsDone / 4 : 0;
          const work = w === 'done' ? 1 : w === 'part' ? 0.5 : 0;
          return (
            <View key={i} style={{ alignItems: 'center', gap: 5 }}>
              <View style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
                <Svg width={SIZE} height={SIZE} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
                  <Ring r={rOut} w={OUT} frac={meals} col={meals >= 0.75 ? c.good : AMBER} track="rgba(46,230,168,0.16)" dash={!l} />
                  <Ring r={rIn} w={IN} frac={work} col={w === 'done' ? c.accent : AMBER} track="rgba(47,107,234,0.18)" dash={!l} />
                </Svg>
                {w === 'rest' ? <Moon size={11} color={c.muted} /> : null}
              </View>
              <Text style={{ fontFamily: today ? font.geist600 : font.geist400, fontSize: 11, lineHeight: 15, color: today ? c.ink : c.muted }}>{DAYS[i]}</Text>
              {today ? <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: c.ink, marginTop: -3 }} /> : <View style={{ height: 1 }} />}
            </View>
          );
        })}
      </View>
      <View accessibilityElementsHidden style={{ flexDirection: 'row', justifyContent: 'center', gap: 16 }}>
        {([['Outer ring, meals', c.good], ['Inner ring, workout', c.accent]] as const).map(([t, col]) => (
          <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: col }} /><Text style={{ fontFamily: font.geist400, fontSize: 11, lineHeight: 16, color: c.muted }}>{t}</Text></View>
        ))}
      </View>
    </View>
  );
}
