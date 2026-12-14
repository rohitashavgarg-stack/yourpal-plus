import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Award, ChevronRight, ClipboardCheck, Droplets, Dumbbell, Flame, Footprints, Medal, Scale, Target, Trophy } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { CardEdge } from '@/ui/Glass';
import type { Member } from '@/mock/data';
import type { Story } from '@/mock/memberStory';
import { BadgeArt } from './BadgeArt';
import { Glow } from './TrendCards';

const ICON: Record<string, React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>> = { first: Dumbbell, w4: Flame, w12: Flame, pr1: Trophy, pr5: Medal, kg1: Scale, half: Target, water: Droplets, steps: Footprints, assess: ClipboardCheck };

// Achievements on the Overview: how many badges are earned, the last few earned and the closest one still to earn. Opens the Streaks and badges page.
export function BadgesCard({ m, story }: { m: Member; story: Story }) {
  const shown = [...story.badges.filter((b) => b.earned).slice(-4), ...(story.closest ? [story.closest] : [])].slice(0, 5);
  const cl = story.closest;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={'Achievements, ' + story.badgesEarned + ' of ' + story.badges.length + ' badges earned. Open'} onPress={() => router.push(('/badges/' + m.id) as never)} style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
      <View style={{ borderRadius: 28, backgroundColor: c.card, padding: 18, gap: 14, overflow: 'hidden' }}>
        <Glow color="#F2B84B" />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(242,184,75,0.16)', alignItems: 'center', justifyContent: 'center' }}><Award size={17} color="#F2B84B" /></View>
          <Text style={{ flex: 1, fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>Achievements</Text>
          <ChevronRight size={16} color={c.muted} />
        </View>
        <View>
          <Text style={{ fontFamily: font.outfit600, fontSize: 30, lineHeight: 40, letterSpacing: -0.6, color: c.ink }}>{story.badgesEarned}<Text style={{ fontFamily: font.outfit600, fontSize: 17, letterSpacing: 0, color: c.muted }}>{' of ' + story.badges.length + ' earned'}</Text></Text>
          {cl ? <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>{'Closest: ' + cl.title + ', ' + (cl.have ?? 0) + ' of ' + (cl.need ?? 0)}</Text> : null}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {shown.map((b) => <BadgeArt key={b.id} id={b.id} icon={ICON[b.id] ?? Award} earned={!!b.earned} size={52} />)}
        </View>
        <CardEdge radius={28} />
      </View>
    </Pressable>
  );
}
