import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { c, font } from '@/theme/tokens';
import { Button, Txt } from '@/ui/primitives';
import { Field } from '@/ui/Field';
import { Segmented } from '@/ui/Segmented';
import { BottomAction, PageHeader } from '@/ui/Shell';
import { goBack } from '@/ui/nav';

const GOALS_WORKOUT = ['Weight loss', 'Muscle gain', 'Lean body', 'Strength', 'Flexibility', 'Agility', 'General fitness'];
const GOALS_DIET = ['Weight loss', 'Muscle gain', 'Weight gain', 'Disease management', 'General fitness'];

// The first step of making a plan by hand, as a page of its own (like the other inner pages): name, goal, level (a workout)
// and length. The back arrow cancels. Start building opens the builder with these details.
export default function NewPlan() {
  const { kind } = useLocalSearchParams<{ kind?: string }>();
  const diet = kind === 'diet';
  const ins = useSafeAreaInsets();
  const GOALS = diet ? GOALS_DIET : GOALS_WORKOUT;
  const [goal, setGoal] = useState('Weight loss');
  const [weeks, setWeeks] = useState('8 weeks');
  const [level, setLevel] = useState('Intermediate');
  const [name, setName] = useState('Weight loss, 8 weeks');
  const [touched, setTouched] = useState(false);
  const suggested = goal + ', ' + weeks;
  const start = () => {
    const n = name.trim() || suggested;
    router.replace(('/plan/new?kind=' + (diet ? 'diet' : 'workout') + '&name=' + encodeURIComponent(n) + '&goal=' + encodeURIComponent(goal) + '&level=' + encodeURIComponent(level) + '&weeks=' + encodeURIComponent(weeks)) as never);
  };
  const label = { fontFamily: font.geist500, fontSize: 13, color: c.muted } as const;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: ins.top + 8 + 56 + 12, paddingHorizontal: 16, paddingBottom: Math.max(ins.bottom, 12) + 120, gap: 28 }}>
        <View style={{ gap: 6 }}>
          <Text accessibilityRole="header" style={{ fontFamily: font.outfit600, fontSize: 30, lineHeight: 36, color: c.ink }}>Plan details</Text>
          <Txt variant="sub">Name it and set the goal{diet ? '' : ', level'} and length. You can change these any time.</Txt>
        </View>
        <View style={{ gap: 10 }}>
          <Text style={label}>Plan name</Text>
          <Field solid value={name} onChangeText={(v) => { setTouched(true); setName(v); }} placeholder={suggested} accessibilityLabel="Plan name" />
        </View>
        <View style={{ gap: 10 }}>
          <Text style={label}>Goal</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {GOALS.map((g) => {
              const on = goal === g;
              return (
                <Pressable key={g} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { setGoal(g); if (!touched) setName(g + ', ' + weeks); }} style={{ height: 44, borderRadius: 22, paddingHorizontal: 18, justifyContent: 'center', backgroundColor: on ? c.white : c.surface, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                  <Text style={{ fontFamily: font.geist500, fontSize: 14, color: on ? c.dark : c.ink }}>{g}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        {!diet ? (
          <View style={{ gap: 10 }}>
            <Text style={label}>Level</Text>
            <Segmented items={['Beginner', 'Intermediate', 'Advanced']} value={level} onChange={setLevel} />
          </View>
        ) : null}
        <View style={{ gap: 10 }}>
          <Text style={label}>Plan length</Text>
          <Segmented items={['4 weeks', '8 weeks', '12 weeks']} value={weeks} onChange={(w) => { setWeeks(w); if (!touched) setName(goal + ', ' + w); }} />
        </View>
      </ScrollView>
      <PageHeader onBack={() => goBack('/plans')} />
      <BottomAction>
        <Button label="Start building" height={56} disabled={!name.trim()} onPress={start} />
      </BottomAction>
    </View>
  );
}
