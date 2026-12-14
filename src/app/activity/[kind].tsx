import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { c } from '@/theme/tokens';
import { memberById } from '@/state/store';
import { SoftGlow } from '@/ui/Glass';
import { BottomAction, PageHeader } from '@/ui/Shell';
import { goBack } from '@/ui/nav';
import { ActivityDayPage } from '@/components/DailyLog';

// The workout or the meals a member logged, day by day: the day strip first, then that day's log. Read only.
export default function ActivityLog() {
  const { kind, m: mid, day } = useLocalSearchParams<{ kind: string; m: string; day?: string }>();
  const id = (mid as string) ?? 'aarav';
  const m = memberById(id);
  const ins = useSafeAreaInsets();
  const [bar, setBar] = useState<React.ReactNode>(null); // the sticky Cancel and Save of the workout editor
  const k = kind === 'meals' ? 'meals' : 'workout';
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: -150, top: -150 }}>
        <SoftGlow color="#FFFFFF" size={460} opacity={0.16} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 88, paddingHorizontal: 16, paddingBottom: 80 }}>
        <Animated.View entering={FadeIn.duration(180)}>
          <ActivityDayPage startBack={day != null ? Number(day) : undefined} setBar={setBar} kind={k} m={m} first={m.name.split(' ')[0]} week={m.week} weeks={m.weeks} />
        </Animated.View>
      </ScrollView>
      {bar ? <BottomAction>{bar}</BottomAction> : null}
      <PageHeader title={k === 'workout' ? 'Workout' : 'Meals'} sub={m.name} onBack={() => goBack('/member/' + id)} />
    </View>
  );
}
