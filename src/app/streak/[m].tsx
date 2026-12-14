import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Award, ClipboardCheck, Droplets, Dumbbell, Flame, Footprints, Medal, Scale, Target, Trophy } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById, useStore } from '@/state/store';
import { PageHeader } from '@/ui/Shell';
import { CardEdge } from '@/ui/Glass';
import { STAGE_OF_PANEL, storyFor, type Badge } from '@/mock/memberStory';
import { Glow } from '@/features/member/TrendCards';
import { BADGE_HINT, BADGE_LOOK, BadgeArt } from '@/features/member/BadgeArt';

// The member app's "Streaks and badges" page, for one member: the streak card, the last 12 weeks, the rest pass note, then the badges.
const FLAME = '#FF8A3D';
const MILESTONES = [4, 8, 12];
const ICON: Record<string, React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>> = { first: Dumbbell, w4: Flame, w12: Flame, pr1: Trophy, pr5: Medal, kg1: Scale, half: Target, water: Droplets, steps: Footprints, assess: ClipboardCheck };

function Over({ children }: { children: string }) {
  return <Text accessibilityRole="header" style={{ marginTop: 14, paddingHorizontal: 4, fontFamily: font.geist500, fontSize: 12, lineHeight: 18, letterSpacing: 1, color: c.muted }}>{children}</Text>;
}

function BadgeCard({ b, weeks }: { b: Badge; weeks: number }) {
  const Icon = ICON[b.id] ?? Award;
  const have = b.id === 'w12' ? weeks : b.have;
  const earned = !!b.earned;
  const look = BADGE_LOOK[b.id] ?? BADGE_LOOK.first;
  return (
    <View accessible accessibilityLabel={earned ? b.title + ', earned ' + b.earned : b.title + ', locked. ' + BADGE_HINT[b.id] + (b.need ? '. ' + have + ' of ' + b.need : '')} style={{ width: '48%', backgroundColor: c.card, borderRadius: 24, paddingHorizontal: 12, paddingVertical: 16, gap: 10, minHeight: 200, alignItems: 'center', overflow: 'hidden' }}>
      {earned ? <Glow color={look.b} /> : null}
      <BadgeArt id={b.id} icon={Icon} earned={earned} />
      <View style={{ gap: 2, alignItems: 'center' }}>
        <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, textAlign: 'center', color: earned ? c.ink : c.muted }}>{b.title}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, textAlign: 'center', color: c.muted }}>{earned ? 'Earned ' + b.earned : BADGE_HINT[b.id]}</Text>
      </View>
      {!earned && b.need ? (
        <View style={{ marginTop: 'auto', gap: 4, alignSelf: 'stretch' }}>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: c.track }}><View style={{ width: Math.min(100, Math.round(((have ?? 0) / b.need) * 100)) + '%', height: 6, borderRadius: 3, backgroundColor: look.b }} /></View>
          <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, textAlign: 'center', color: c.muted }}>{have + ' of ' + b.need}</Text>
        </View>
      ) : null}
      <CardEdge radius={24} />
    </View>
  );
}

export default function StreakPage() {
  const { m: mid } = useLocalSearchParams<{ m: string }>();
  const m = memberById((mid as string) ?? 'aarav');
  const { memberStage } = useStore();
  const story = storyFor(m, STAGE_OF_PANEL[memberStage] ?? null);
  const ins = useSafeAreaInsets();
  const first = m.name.split(' ')[0];
  const s = story.streak;
  const [w, setW] = useState(0);
  const F = 54, BAR = 24;
  const pct = Math.min(1, s.weeks / 12);
  const toGo = Math.max(0, story.planned - s.weekDone);
  const line = s.kept ? 'Week complete. The streak is safe.' : s.fresh ? first + ' has not finished a full week yet.' : s.weeks === 0 ? 'Start again: finish ' + story.planned + ' sessions this week.' : toGo + (toGo === 1 ? ' more session' : ' more sessions') + ' this week to keep it going.';
  const next = MILESTONES.find((x) => s.weeks < x);
  const cells = [...s.history.slice(-11), null] as (boolean | null)[];
  const pad = 12 - cells.length;
  const earned = story.badges.filter((b) => b.earned).length;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 88, paddingHorizontal: 16, paddingBottom: 60, gap: 12 }}>
        <View style={{ backgroundColor: c.card, borderRadius: 28, padding: 20, gap: 8, overflow: 'hidden' }}>
          <Glow color={FLAME} />
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
            <Text style={{ fontFamily: font.outfit600, fontSize: 44, lineHeight: 56, letterSpacing: -1.2, color: FLAME }}>{s.weeks}</Text>
            <Text style={{ fontFamily: font.geist600, fontSize: 28, lineHeight: 34, letterSpacing: -0.6, color: c.ink }}>Week streak</Text>
          </View>
          <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 22, color: c.muted }}>{line}</Text>
          <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: F, marginTop: 8 }}>
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: BAR, borderRadius: BAR / 2, backgroundColor: '#2B3342', overflow: 'hidden' }}>
              <LinearGradient colors={['#FFB347', '#F0692C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: (Math.max(pct * 100, s.weeks > 0 ? 6 : 0)) + '%', height: '100%', borderRadius: BAR / 2 }} />
            </View>
            {w > 0 ? MILESTONES.map((n) => {
              const reached = s.weeks >= n;
              return (
                <View key={n} style={{ position: 'absolute', left: Math.min(Math.max((n / 12) * w - F / 2, 0), w - F), top: 3, width: F, height: F, alignItems: 'center', justifyContent: 'center' }}>
                  <Flame size={F} color={reached ? '#F0692C' : '#7A86A0'} fill={reached ? '#F0692C' : '#48526A'} strokeWidth={1.5} />
                  <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingTop: 10 }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 20, color: reached ? '#FFFFFF' : '#E3E8F3' }}>{n}</Text>
                  </View>
                </View>
              );
            }) : null}
          </View>
          <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, color: c.muted }}>{next ? (next - s.weeks) + (next - s.weeks === 1 ? ' week' : ' weeks') + ' to the ' + next + '-week badge' : 'All streak badges earned'}</Text>
          <View style={{ height: 1, backgroundColor: c.line, marginVertical: 6 }} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {Array.from({ length: story.planned }, (_, i) => <View key={i} style={{ flex: 1, height: 14, borderRadius: 7, backgroundColor: i < s.weekDone ? FLAME : '#2B3342' }} />)}
          </View>
          <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, color: c.muted }}>{first + ' has completed '}<Text style={{ fontFamily: font.geist600, color: FLAME }}>{s.weekDone}</Text>{' of ' + story.planned + ' sessions this week'}</Text>
          <CardEdge radius={28} />
        </View>

        <Over>LAST 12 WEEKS</Over>
        <View style={{ backgroundColor: c.card, borderRadius: 24, padding: 16, gap: 10, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {Array.from({ length: pad }, (_, i) => <View key={'p' + i} style={{ flex: 1, height: 28, borderRadius: 8, backgroundColor: c.surface2 }} />)}
            {cells.map((k, i) => <View key={i} style={{ flex: 1, height: 28, borderRadius: 8, backgroundColor: k === null ? (s.kept ? FLAME : 'transparent') : k ? FLAME : c.surface3, borderWidth: k === null && !s.kept ? 2 : 0, borderStyle: 'dashed', borderColor: c.chipLine }} />)}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, color: c.muted }}>12 weeks ago</Text>
            <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, color: c.muted }}>This week</Text>
          </View>
          <CardEdge radius={24} />
        </View>

        <View style={{ borderRadius: 18, backgroundColor: c.accentFill, padding: 14, gap: 2 }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 20, color: c.accent }}>1 rest pass a month</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.accent }}>If a week is missed, a rest pass keeps the streak. It is used automatically. A membership pause also freezes it.</Text>
        </View>
      </ScrollView>
      <PageHeader title="Streaks and badges" sub={m.name} />
    </View>
  );
}
