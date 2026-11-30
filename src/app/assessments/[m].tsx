import React from 'react';
import { ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { c } from '@/theme/tokens';
import { memberById } from '@/state/store';
import { SoftGlow } from '@/ui/Glass';
import { PageHeader } from '@/ui/Shell';
import { AssessmentHistoryBody } from '@/components/AssessmentHistory';

// The history page of one member: the next assessment first, then every finished one.
export default function AssessmentHistory() {
  const { m: mid } = useLocalSearchParams<{ m: string }>();
  const id = (mid as string) ?? 'aarav';
  const m = memberById(id);
  const ins = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: -150, top: -150 }}>
        <SoftGlow color="#FFFFFF" size={460} opacity={0.16} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 88, paddingHorizontal: 16, paddingBottom: 60, gap: 12 }}>
        <AssessmentHistoryBody id={id} />
      </ScrollView>
      <PageHeader title="Assessments" sub={m.name} />
    </View>
  );
}
