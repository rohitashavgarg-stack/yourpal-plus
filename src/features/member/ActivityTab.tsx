import React from 'react';
import { healthFlag } from '@/state/healthFlag';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import type { Member } from '@/mock/data';
import type { Activity } from '@/mock/activity';
import { KCAL_TARGET, onKcalTarget, type Story } from '@/mock/memberStory';
import { Bars, Big, Box, Eyebrow, Rule, Sect, Small, Tag, Title } from './parts';

// What the member did: this week at a glance, today, the calories for 7 days, and the days before today.
// Water and steps live here and nowhere else on the page.
const Bar = ({ pct, color }: { pct: number; color: string }) => (
  <View style={{ height: 8, borderRadius: 4, backgroundColor: c.track }}>
    <View style={{ width: Math.min(100, Math.round(pct * 100)) + '%', height: 8, borderRadius: 4, backgroundColor: color }} />
  </View>
);

export function ActivityTab({ m, story, act }: { m: Member; story: Story; act: Activity }) {
  const first = m.name.split(' ')[0];
  const planDays = m.plan ? (m.plan.includes('3') ? [0, 2, 4] : [0, 1, 3, 4]) : [];
  const todayIdx = 4;
  const w = story.streak.weekDone;
  const open = (k: 'workout' | 'meals') => router.push(('/activity/' + k + '?m=' + m.id) as never);
  const onTarget = story.kcal.filter(onKcalTarget).length;
  const focus = ['Push day', 'Pull day', 'Legs', 'Upper body', 'Full body'];
  const earlier = [
    { d: 'Thursday', plan: planDays.includes(3) },
    { d: 'Wednesday', plan: planDays.includes(2) },
    { d: 'Tuesday', plan: planDays.includes(1) },
    { d: 'Monday', plan: planDays.includes(0) },
  ].filter((x) => x.plan || true).slice(0, 3);
  const w1 = act.water, s1 = act.steps;

  return (
    <View>
      <Sect first title="This week" action="17 to 23 Nov" />
      <Box style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => {
            const pi = planDays.indexOf(i);
            const isPlan = pi >= 0;
            const state = i < todayIdx ? (isPlan ? (pi < w ? 'done' : 'part') : 'none') : 'later';
            const bg = state === 'done' ? c.good : state === 'part' ? c.amber : c.surface2;
            return (
              <View key={i} accessible accessibilityLabel={d + ', ' + (state === 'done' ? 'logged' : state === 'part' ? 'partly logged' : i === todayIdx ? 'today' : 'nothing')} style={{ alignItems: 'center', gap: 4 }}>
                <Text style={{ fontFamily: i === todayIdx ? font.geist600 : font.geist400, fontSize: 11, lineHeight: 16, color: i === todayIdx ? c.ink : c.muted }}>{d}</Text>
                <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: bg, borderWidth: i === todayIdx ? 2 : 0, borderColor: c.ink }} />
              </View>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {[['Logged', c.good], ['Partly', c.amber], ['Not logged', c.surface3]].map(([l, col]) => (
            <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: col }} /><Small>{l}</Small></View>
          ))}
        </View>
      </Box>

      <Eyebrow>Today, Wednesday</Eyebrow>
      <View style={{ gap: 12 }}>
        <Box onPress={() => open('workout')} label="Workout today, open" style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Title>Workout</Title>
            <Tag text={act.workout.state === 'done' ? 'Logged' : act.workout.state === 'planned' ? 'Planned 6:00 pm' : 'No plan'} tone={act.workout.state === 'done' ? 'good' : act.workout.state === 'planned' ? 'warn' : 'grey'} />
          </View>
          <Small>{act.workout.state === 'none' ? 'No workout plan yet.' : (m.plan ?? 'Workout') + (act.workout.state === 'done' ? ', done today.' : ', not started.')}</Small>
        </Box>
        <Box onPress={() => open('meals')} label="Meals today, open" style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Title>Meals</Title>
            <Small>{act.meals.of ? act.meals.done + ' of ' + act.meals.of + ' meals' : 'No diet plan'}</Small>
          </View>
          <Big value={act.meals.kcal.toLocaleString('en-IN')} unit={'of ' + KCAL_TARGET.toLocaleString('en-IN') + ' kcal'} size={30} />
          <Bar pct={act.meals.kcal / KCAL_TARGET} color={c.good} />
        </Box>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Box style={{ flex: 1, gap: 6 }}>
            <Small>Water</Small>
            <Big value={String(w1.v)} unit={'of ' + w1.of + ' L'} size={26} />
            <Bar pct={w1.v / w1.of} color="#5AA8F5" />
          </Box>
          {healthFlag.show ? <Box style={{ flex: 1, gap: 6 }}>
            <Small>Steps</Small>
            <Big value={s1.v.toLocaleString('en-IN')} size={26} />
            <Bar pct={s1.v / s1.of} color={c.good} />
          </Box> : null}
        </View>
      </View>

      <Sect title="Calories, last 7 days" />
      <Box style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Big value={String(onTarget)} unit="of 7 days on target" size={26} />
        </View>
        <Bars values={story.kcal} max={2400} cur={6} target={KCAL_TARGET} colorOf={(v) => (onKcalTarget(v) ? c.good : c.muted)} labels={['T', 'F', 'S', 'S', 'M', 'T', 'W']} />
        <Small>{'The dashed line is ' + KCAL_TARGET.toLocaleString('en-IN') + ' kcal. On target is within 10%.'}</Small>
      </Box>

      <Eyebrow>Earlier this week</Eyebrow>
      <Box pad={0}>
        {earlier.map((e, i) => {
          const done = i !== 1 || w >= 3;
          return (
            <React.Fragment key={e.d}>
              <Pressable accessibilityRole="button" accessibilityLabel={e.d + ', open'} onPress={() => open('workout')} style={{ minHeight: 68, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Title>{e.d}</Title>
                  <Small>{focus[(m.id.length + i) % focus.length] + (done ? ', 55 min' : ', 3 of 5 exercises')}</Small>
                </View>
                <Tag text={done ? 'Logged' : 'Partly'} tone={done ? 'good' : 'warn'} />
                <ChevronRight size={18} color={c.muted} />
              </Pressable>
              {i < earlier.length - 1 ? <Rule /> : null}
            </React.Fragment>
          );
        })}
      </Box>
      <Small style={{ marginTop: 10 }}>{'Open a day to go through what ' + first + ' logged.'}</Small>
    </View>
  );
}
