import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Activity, ChevronRight, ClipboardList, Dumbbell, TrendingUp } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { CardEdge } from '@/ui/Glass';
import type { Member } from '@/mock/data';
import type { Story } from '@/mock/memberStory';
import { TODAY, ctxFor, trend } from './memberTrend';

type Go = 'activity' | 'progress' | 'plans';
const sod = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// One row for each tab: a line of what is going on there and a chevron that opens it. The Overview only summarises; the numbers live on the tabs.
function Row({ icon, tint, title, line, quiet, onPress, last }: { icon: React.ReactNode; tint: string; title: string; line: string; quiet?: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title + '. ' + line + (quiet ? '. ' + quiet : '') + '. Open'} onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1, minHeight: 72, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line })}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: tint + '26', alignItems: 'center', justifyContent: 'center' }}>{icon}</View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 18, color: c.muted }}>{title}</Text>
        <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 23, color: c.ink }}>{line}</Text>
        {quiet ? <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>{quiet}</Text> : null}
      </View>
      <ChevronRight size={18} color={c.muted} />
    </Pressable>
  );
}

export function OverviewSummary({ m, story, workoutName, dietName, checkIn, assessed, onGo }: { m: Member; story: Story; workoutName?: string | null; dietName?: string | null; checkIn?: string | null; assessed: boolean; onGo: (t: Go) => void }) {
  const ctx = ctxFor(m, story);
  const w = trend('weight', 'week', sod(TODAY), ctx);
  const d = trend('diet', 'week', sod(TODAY), ctx);
  const wNums = w.vals.filter((v): v is number => v != null);
  const kg = wNums.length ? wNums[wNums.length - 1].toFixed(1) : String(m.weightKg);
  const done = story.streak.weekDone, planned = story.planned;
  const first = m.name.split(' ')[0];
  const wChange = w.change ? w.change.value + ' ' + (w.change.up ? 'up' : 'down') + ' ' + w.change.caption : 'Latest weigh-in';
  return (
    <View style={{ borderRadius: 24, backgroundColor: c.card, paddingHorizontal: 16, overflow: 'hidden' }}>
      <Row icon={<Activity size={20} color="#FF8A3D" />} tint="#FF8A3D" title="This week" line={done + ' of ' + planned + ' workouts done'} quiet={(story.streak.weeks ? story.streak.weeks + ' week streak' : 'No streak yet') + (checkIn ? ', checked in ' + checkIn : '')} onPress={() => onGo('activity')} />
      <Row icon={<TrendingUp size={20} color={c.accent} />} tint="#2F6BEA" title="Progress" line={kg + ' kg, ' + (d.hasData ? d.big + ' kcal a day' : 'no meals logged')} quiet={wChange} onPress={() => onGo('progress')} />
      <Row icon={<Dumbbell size={20} color="#2EE6A8" />} tint="#2EE6A8" title="Plans" line={workoutName ? workoutName : 'No workout plan yet'} quiet={'Week ' + m.week + ' of ' + m.weeks + (dietName ? ', ' + dietName : '')} onPress={() => onGo('plans')} last={!assessed} />
      {assessed ? <Row icon={<ClipboardList size={20} color="#F2B84B" />} tint="#F2B84B" title="Assessment" line="Reassessment 1, 6 of 7 improved" quiet={'Next one is due 26 Nov, with ' + first} onPress={() => onGo('progress')} last /> : null}
      <CardEdge radius={24} />
    </View>
  );
}
