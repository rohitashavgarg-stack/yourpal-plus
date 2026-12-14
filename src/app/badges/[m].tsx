import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Award, ClipboardCheck, Droplets, Dumbbell, Flame, Footprints, Medal, Scale, Target, Trophy } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById, useStore } from '@/state/store';
import { PageHeader } from '@/ui/Shell';
import { CardEdge } from '@/ui/Glass';
import { STAGE_OF_PANEL, storyFor, type Badge } from '@/mock/memberStory';
import { BadgeArt, BADGE_HINT } from '@/features/member/BadgeArt';

const ICON: Record<string, React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>> = { first: Dumbbell, w4: Flame, w12: Flame, pr1: Trophy, pr5: Medal, kg1: Scale, half: Target, water: Droplets, steps: Footprints, assess: ClipboardCheck };
const GOLD = '#F2B84B';

// Every badge for one member: what is earned and when, and for the rest how close the member is and what earns it.
function BadgeTile({ b }: { b: Badge }) {
  const earned = !!b.earned;
  const pct = b.need ? Math.min(1, (b.have ?? 0) / b.need) : 0;
  return (
    <View accessible accessibilityLabel={b.title + ', ' + (earned ? 'earned ' + b.earned : 'locked, ' + (b.need ? (b.have ?? 0) + ' of ' + b.need + '. ' : '') + (BADGE_HINT[b.id] ?? ''))} style={{ width: '48%', borderRadius: 24, backgroundColor: c.card, padding: 14, gap: 8, alignItems: 'center', overflow: 'hidden' }}>
      <BadgeArt id={b.id} icon={ICON[b.id] ?? Award} earned={earned} size={76} />
      <Text numberOfLines={2} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: earned ? c.ink : c.muted, textAlign: 'center' }}>{b.title}</Text>
      {earned ? (
        <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 17, color: c.muted }}>{'Earned ' + b.earned}</Text>
      ) : (
        <View style={{ alignSelf: 'stretch', gap: 6 }}>
          {b.need ? (
            <>
              <View style={{ height: 6, borderRadius: 3, backgroundColor: c.surface3 }}><View style={{ width: Math.round(pct * 100) + '%', height: 6, borderRadius: 3, backgroundColor: GOLD }} /></View>
              <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 17, color: c.ink, textAlign: 'center' }}>{(b.have ?? 0) + ' of ' + b.need}</Text>
            </>
          ) : null}
          <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 17, color: c.muted, textAlign: 'center' }}>{BADGE_HINT[b.id] ?? ''}</Text>
        </View>
      )}
      <CardEdge radius={24} />
    </View>
  );
}

export default function BadgesPage() {
  const { m: mid } = useLocalSearchParams<{ m: string }>();
  const m = memberById((mid as string) ?? 'aarav');
  const { memberStage } = useStore();
  const story = storyFor(m, STAGE_OF_PANEL[memberStage] ?? null);
  const ins = useSafeAreaInsets();
  const earned = story.badges.filter((b) => b.earned);
  const locked = story.badges.filter((b) => !b.earned).sort((a, b) => ((b.have ?? 0) / (b.need ?? 1)) - ((a.have ?? 0) / (a.need ?? 1)));
  const cl = story.closest;
  const H = ({ t }: { t: string }) => <Text accessibilityRole="header" style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 18, letterSpacing: 0.8, color: c.muted, marginTop: 12 }}>{t.toUpperCase()}</Text>;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 88, paddingHorizontal: 16, paddingBottom: 60, gap: 12 }}>
        <View style={{ borderRadius: 28, backgroundColor: c.card, padding: 18, gap: 10, overflow: 'hidden' }}>
          <Text style={{ fontFamily: font.outfit600, fontSize: 42, lineHeight: 52, letterSpacing: -1, color: c.ink }}>{earned.length}<Text style={{ fontFamily: font.outfit600, fontSize: 20, letterSpacing: 0, color: c.muted }}>{' of ' + story.badges.length + ' earned'}</Text></Text>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {story.badges.map((b) => <View key={b.id} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: b.earned ? GOLD : c.surface3 }} />)}
          </View>
          {cl ? <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{'Closest next: '}<Text style={{ fontFamily: font.geist600, color: c.ink }}>{cl.title}</Text>{', ' + (cl.have ?? 0) + ' of ' + (cl.need ?? 0)}</Text> : null}
          <CardEdge radius={28} />
        </View>
        {earned.length ? <H t={'Earned, ' + earned.length} /> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
          {earned.map((b) => <BadgeTile key={b.id} b={b} />)}
        </View>
        {locked.length ? <H t={'Still to earn, ' + locked.length} /> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
          {locked.map((b) => <BadgeTile key={b.id} b={b} />)}
        </View>
      </ScrollView>
      <PageHeader title="Badges" sub={m.name} />
    </View>
  );
}
