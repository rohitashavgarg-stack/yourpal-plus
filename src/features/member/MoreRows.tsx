import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, Dumbbell, Flame, Ruler, Users } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { CardEdge } from '@/ui/Glass';
import type { Member } from '@/mock/data';
import type { Story } from '@/mock/memberStory';
import { muscleGroups } from './TrendCards';

type R = { key: string; Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>; tint: string; title: string; line: string; sub: string; to: string };

// The pages under the trends (lifts, measurements, muscles, streak) as rows of the same size as the trend rows, so the whole section reads as one compact list.
export function MoreRows({ m, story }: { m: Member; story: Story }) {
  const L = story.lifts[0];
  const g = muscleGroups(m, story);
  const trained = g.filter((x) => x.done > 0).length;
  const s = story.streak;
  const kg = story.weight.now;
  const rows: R[] = [
    ...(L ? [{ key: 'lifts', Icon: Dumbbell, tint: '#F2B84B', title: 'Lifts and PRs', line: L.kg + ' kg ' + L.n.toLowerCase(), sub: 'Latest PR on ' + L.day + ' Nov', to: '/prs/' + m.id }] : []),
    { key: 'meas', Icon: Ruler, tint: '#7F8CFF', title: 'Body measurements', line: 'Waist ' + Math.round(78 + (kg - 70) * 0.95) + ' cm', sub: 'Chest ' + Math.round(94 + (kg - 70) * 0.55) + ' cm, arm ' + (30 + (kg - 70) * 0.12).toFixed(1) + ' cm', to: '/body/' + m.id },
    { key: 'mus', Icon: Users, tint: c.accent, title: 'Muscles trained', line: trained + ' of 6 groups', sub: trained === 6 ? 'Every group trained this week' : 'This week', to: '/muscles/' + m.id },
    { key: 'str', Icon: Flame, tint: '#FF8A3D', title: 'Streaks and badges', line: s.weeks + (s.weeks === 1 ? ' week' : ' weeks'), sub: s.weekDone + ' of ' + story.planned + ' sessions this week', to: '/streak/' + m.id },
  ];
  return (
    <View style={{ borderRadius: 28, backgroundColor: c.card, paddingHorizontal: 18, overflow: 'hidden' }}>
      {rows.map(({ key, Icon, tint, title, line, sub, to }, i) => (
        <Pressable key={key} accessibilityRole="button" accessibilityLabel={title + ', ' + line + ', ' + sub + ', open'} onPress={() => router.push(to as never)} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1, minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: i === rows.length - 1 ? 0 : 1, borderBottomColor: c.line })}>
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: tint + '26', alignItems: 'center', justifyContent: 'center' }}><Icon size={18} color={tint} strokeWidth={2} /></View>
          <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
            <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{title}</Text>
            <Text numberOfLines={1} style={{ fontFamily: font.outfit600, fontSize: 20, lineHeight: 26, letterSpacing: -0.3, color: c.ink }}>{line}</Text>
            <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 17, color: c.muted }}>{sub}</Text>
          </View>
          <ChevronRight size={16} color={c.muted} />
        </Pressable>
      ))}
      <CardEdge radius={28} />
    </View>
  );
}
