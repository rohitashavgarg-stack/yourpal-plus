import React, { useRef } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { c } from '@/theme/tokens';
import { useRepo, useStore } from '@/state/store';
import { Button, Card, Rail, Section, Txt } from '@/ui/primitives';
import { ScreenShell } from '@/ui/Shell';
import { CategoryTiles, FloorBanner, NewMembersDeck } from '@/components/memberCards';
import { AbstractGrid, Celebrate, FloorMats, PaceTrack, SectionBand, SectionBanner } from '@/components/SectionBanner';
import {
  Checklist, CountTiles, DateCard, GroupCard, MilestoneCard, PaceRows, PtActionCard, RequestCard, RiskCard, SearchRow, ThreadRow, MemberRailCard,
} from '@/components/dashboardCards';

export default function Dashboard() {
  const { dash, isEmpty, members } = useRepo();
  const fresh = members.filter((x) => x.footer.startsWith('Joined')).map((x) => x.id);
  const { programId } = useStore();
  const scroll = useRef<any>(null);
  const ys = useRef<Record<string, number>>({});
  const mark = (k: string) => ({ onLayout: (e: { nativeEvent: { layout: { y: number } } }) => (ys.current[k] = e.nativeEvent.layout.y) });
  const go = (k: string) => scroll.current?.scrollTo({ y: (ys.current[k] ?? 0) + 120, animated: true });

  const todo = dash.carried.length + dash.today.length;
  const sub = isEmpty
    ? 'You are all caught up'
    : programId === 'iw'
      ? 'Two PT members to see today'
      : `${dash.today.length + dash.carried.length} to do${dash.carried.length ? `, ${dash.carried.length} carried over` : ''}`;

  return (
    <ScreenShell title={isEmpty ? 'Nothing to do right now' : 'Dashboard'} sub={sub} scrollRef={scroll}>
      <View style={{ marginTop: 4 }}>
        {!isEmpty ? (
          <CategoryTiles
            items={[
              { key: 'replies', title: 'Replies', sub: dash.replies.length + ' unread', n: dash.replies.length, kind: 'chat', color: '#4C82F7', onPress: () => go('replies') },
              { key: 'reassess', title: 'Reassess', sub: dash.reassessments.length + ' due', n: dash.reassessments.length, kind: 'bars', color: '#8C7DFF', onPress: () => go('reassess') },
              { key: 'requests', title: 'Requests', sub: dash.requests.length + ' waiting', n: dash.requests.length, kind: 'swap', color: '#5AA8F5', onPress: () => go('requests') },
              { key: 'sessions', title: 'Sessions', sub: todo + ' to mark today', n: todo, kind: 'dumbbell', color: '#3CCB9A', onPress: () => go('carried') },
            ]}
          />
        ) : null}
        <View style={{ marginTop: 24 }}>
          <FloorBanner tag="On the floor now" text="See who has checked in" onPress={() => router.navigate('/members')} />
        </View>
      </View>

      {isEmpty ? (
        <View style={{ alignItems: 'center', paddingTop: 40, gap: 12 }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: c.goodFill, alignItems: 'center', justifyContent: 'center' }}><Check size={32} color={c.good} /></View>
          <Txt variant="h1" style={{ marginTop: 8 }}>You are all caught up</Txt>
          <Txt variant="sub" style={{ textAlign: 'center', maxWidth: 300 }}>
            PT members with a session to mark stay here until you do. Floor members are one search away.
          </Txt>
          <Button label="Find a member" kind="white" onPress={() => router.navigate('/members')} style={{ marginTop: 8 }} />
        </View>
      ) : null}

      {todo > 0 ? (
        <View {...mark('carried')}>
          <Section title="Sessions to mark">
            <Rail snap={320}>{[...dash.carried, ...dash.today].map((p) => <PtActionCard key={p.memberId} p={p} />)}</Rail>
          </Section>
        </View>
      ) : null}

      {dash.requests.length ? (
        <View {...mark('requests')}>
          <SectionBand hue="blue" backdrop={<AbstractGrid hue="blue" />}>
            <SectionBanner title="Plan change requests" sub={dash.requests.length + (dash.requests.length === 1 ? ' member is' : ' members are') + ' asking for a change'} kind="plans" hue="blue" onPress={() => router.navigate('/plans')} />
            <Rail snap={288}>{dash.requests.map((r) => <RequestCard key={r.id} r={r} />)}</Rail>
          </SectionBand>
        </View>
      ) : null}

      {dash.replies.length ? (
        <View {...mark('replies')}>
          <Section title="Needs a reply" sub="Unread and waiting on you" onPress={() => router.navigate('/chat')}>
            <Card pad={0}>
              <View style={{ paddingHorizontal: 16 }}>
                {dash.replies.map((t) => <ThreadRow key={t.id} t={t} />)}
              </View>
            </Card>
          </Section>
        </View>
      ) : null}

      {dash.reassessments.length ? (
        <View {...mark('reassess')}>
          <SectionBand hue="orange" backdrop={<AbstractGrid hue="orange" />}>
            <SectionBanner title="Reassessments" sub={dash.reassessments.length + ' due, overdue first'} kind="calendar" hue="orange" onPress={() => router.navigate('/members')} />
            <Rail snap={264}>{dash.reassessments.map((r) => <DateCard key={r.id} r={r} />)}</Rail>
          </SectionBand>
        </View>
      ) : null}


      <Section title="To do">
        <Checklist rows={dash.pending} />
      </Section>

      {dash.goalsBehind.length ? (
        <SectionBand hue="violet" backdrop={<PaceTrack hue="violet" />}>
          <SectionBanner title="Behind on goals" sub="Members against the pace they need" hue="violet" />
          <PaceRows rows={dash.goalsBehind} />
        </SectionBand>
      ) : null}

      {fresh.length ? (
        <Section title="New members" sub="Joined this week, swipe to see the next">
          <NewMembersDeck ids={fresh} />
        </Section>
      ) : null}

      {dash.milestones.length ? (
        <SectionBand hue="gold" backdrop={<Celebrate hue="gold" />}>
          <SectionBanner title="Milestones" sub="Good news to cheer" hue="gold" />
          <Rail snap={158}>{dash.milestones.map((m) => <MilestoneCard key={m.id} m={m as never} />)}</Rail>
        </SectionBand>
      ) : null}

      {dash.watch.length ? (
        <Section title="Watching closely" sub="Members you pinned">
          <Rail snap={232}>{dash.watch.map((id) => <MemberRailCard key={id} id={id} />)}</Rail>
        </Section>
      ) : null}

      {dash.floor.length ? (
        <SectionBand hue="blue" backdrop={<FloorMats />}>
          <SectionBanner title="On your floor" sub="Members without a PT pack" hue="blue" onPress={() => router.navigate('/members')} />
          <Rail snap={320}>{dash.floor.map((g) => <GroupCard key={g.id} g={g} />)}</Rail>
        </SectionBand>
      ) : null}
    </ScreenShell>
  );
}
