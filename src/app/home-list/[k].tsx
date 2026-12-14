import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { Avatar } from '@/ui/primitives';
import { PageHeader } from '@/ui/Shell';
import { detail, useHomeData, type Key } from '@/components/HomeTops';

// The list behind a number on Home: the members, a line about each and one value. A full page, not a sheet, so a long roster has room.
export default function HomeListPage() {
  const { k } = useLocalSearchParams<{ k: string }>();
  const ins = useSafeAreaInsets();
  const d = useHomeData();
  const info = detail((k as Key) ?? 'ontrack', d);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 88, paddingHorizontal: 16, paddingBottom: 60, gap: 8 }}>
        {info.rows.length ? info.rows.map(({ m, line, value, tone }, i) => (
          <Pressable key={m.id + i} accessibilityRole="button" accessibilityLabel={m.name + ', ' + line + (value ? ', ' + value : '') + ', open'} onPress={() => router.push(('/member/' + m.id) as never)} style={({ pressed }) => ({ minHeight: 68, borderRadius: 20, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: pressed ? c.surface3 : c.card })}>
            <Avatar name={m.name} size={44} />
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15.5, lineHeight: 21, color: c.ink }}>{m.name}</Text>
              <Text numberOfLines={2} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>{line}</Text>
            </View>
            {value ? <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: tone ?? c.ink }}>{value}</Text> : null}
            <ChevronRight size={16} color={c.muted} />
          </Pressable>
        )) : <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted, paddingVertical: 24, textAlign: 'center' }}>{info.empty}</Text>}
      </ScrollView>
      <PageHeader title={info.title} sub={info.sub} />
    </View>
  );
}
