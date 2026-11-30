import React, { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById, useRepo, useStore } from '@/state/store';
import { Button, Card, Rail, Section, Txt } from '@/ui/primitives';
import { ScreenShell } from '@/ui/Shell';
import { FloorBanner, NewMembersDeck } from '@/components/memberCards';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TodoList, TodoRow, WeekStrip } from '@/components/todayCards';
import { Celebrate, SectionBand, SectionBanner } from '@/components/SectionBanner';
import {
  DateCard, MilestoneCard, PaceRows, PtActionCard, RequestCard, SeeAllCard, ThreadRow, ViewAllButton,
} from '@/components/dashboardCards';

export default function Dashboard() {
  const { dash, isEmpty, members, inProg } = useRepo();
  const fresh = members.filter((x) => x.footer.startsWith('Joined')).map((x) => x.id);
  const { programId, showToast, done } = useStore();
  const ins = useSafeAreaInsets();
  const scroll = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const ys = useRef<Record<string, number>>({});
  const mark = (k: string) => ({ onLayout: (e: { nativeEvent: { layout: { y: number } } }) => (ys.current[k] = e.nativeEvent.layout.y) });
  const go = (k: string) => scroll.current?.scrollTo({ y: (ys.current[k] ?? 0) + 120, animated: true });

  const sessions = [...dash.carried, ...dash.today];
  const sub = isEmpty
    ? 'You are all caught up'
    : programId === 'iw'
      ? 'Two PT members to see today'
      : `${sessions.length} to do${dash.carried.length ? `, ${dash.carried.length} carried over` : ''}`;

  // Everything waiting on the trainer: plans to approve, goals to set, members with no plan, members with no assessment yet.
  const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
  const todo: TodoRow[] = [
    ...dash.pending.filter((p) => p.title !== 'Give a plan' && inProg(p.memberId)).map((p) => ({ id: p.id, title: p.title, sub: p.sub, memberId: p.memberId, route: p.route, action: p.icon === 'target' ? 'Set' : 'Review', type: (p.icon === 'target' ? 'goal' : 'plan') as TodoRow['type'] })),
    ...members.filter((m) => !m.plan).map((m) => ({ id: 'np' + m.id, title: 'Give a plan', sub: m.name + ', ' + lower(m.footer), memberId: m.id, route: '/draft?m=' + m.id, action: 'Draft', type: 'plan' as TodoRow['type'] })),
    ...dash.reassessments.filter((r) => r.kind === 'First assessment').map((r) => ({ id: 'fa' + r.id, title: 'First assessment', sub: memberById(r.memberId).name + ', none done yet', memberId: r.memberId, route: '/member/' + r.memberId, action: 'Schedule', type: 'assess' as TodoRow['type'] })),
  ];

  return (
    <ScreenShell title={isEmpty ? 'Nothing to do right now' : 'Dashboard'} sub={sub} scrollRef={scroll}>
      <FloorBanner bleed={ins.top + 8 + 56 + 12} tag="On the floor now" text="See who has checked in" onPress={() => router.navigate('/members')} />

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

      {todo.length ? (
        <Section title="To do" sub={todo.length + (todo.length === 1 ? ' job' : ' jobs') + ' waiting on you'}>
          <TodoList rows={todo} />
        </Section>
      ) : null}

      {!isEmpty ? (
        <Section title="Your week">
          <WeekStrip trained={Math.max(members.length - dash.atRisk.length - 1, 0)} total={members.length} replied="92%" streak={6} />
        </Section>
      ) : null}

      {sessions.length > 0 ? (
        <View {...mark('carried')}>
          <Section title="Sessions to mark" sub={sessions.length + (sessions.length === 1 ? ' member' : ' members') + ' waiting'} onPress={sessions.length > 4 ? () => router.push('/list/sessions' as never) : undefined}>
            <Rail snap={320}>{sessions.slice(0, 5).map((p) => <PtActionCard key={p.memberId} p={p} />)}</Rail>
            {sessions.length > 3 ? <ViewAllButton label="sessions to mark" count={sessions.length} onPress={() => router.push('/list/sessions' as never)} /> : null}
          </Section>
        </View>
      ) : null}

      {dash.reassessments.length ? (
        <View {...mark('reassess')}>
          <SectionBand hue="orange">
            <SectionBanner title="Reassessments" sub={dash.reassessments.length + ' due, overdue first'} hue="orange" onPress={() => router.push('/list/reassess' as never)} />
            <Rail snap={264}>{dash.reassessments.slice(0, 5).map((r) => <DateCard key={r.id} r={r} />)}</Rail>
            {dash.reassessments.length > 3 ? <ViewAllButton label="reassessments" count={dash.reassessments.length} onPress={() => router.push('/list/reassess' as never)} /> : null}
          </SectionBand>
        </View>
      ) : null}

      {dash.requests.length ? (
        <View {...mark('requests')}>
          <SectionBand hue="blue">
            <SectionBanner title="Plan change requests" sub={dash.requests.length + (dash.requests.length === 1 ? ' member is' : ' members are') + ' asking for a change'} hue="blue" onPress={() => router.push('/list/requests' as never)} />
            <Rail snap={288}>{dash.requests.slice(0, 4).map((r) => <RequestCard key={r.id} r={r} />)}</Rail>
            {dash.requests.length > 3 ? <ViewAllButton label="plan change requests" count={dash.requests.length} onPress={() => router.push('/list/requests' as never)} /> : null}
          </SectionBand>
        </View>
      ) : null}

      {dash.replies.length ? (
        <View {...mark('replies')}>
          <Section title="Needs a reply" sub="Unread and waiting on you" onPress={() => router.navigate('/chat')}>
            <Card pad={0}>
              <View style={{ paddingHorizontal: 16 }}>
                {dash.replies.slice(0, 4).map((t) => <ThreadRow key={t.id} t={t} />)}
              </View>
            </Card>
          </Section>
        </View>
      ) : null}

      {fresh.length ? (
        <Section title="New members" sub="Joined this week, swipe to see the next">
          <NewMembersDeck ids={fresh} />
        </Section>
      ) : null}

      {dash.milestones.length ? (
        <SectionBand hue="gold" backdrop={<Celebrate hue="gold" />}>
          <SectionBanner title="Milestones" sub="Good news to cheer" hue="gold" onPress={() => router.push('/list/milestones' as never)} />
          <Rail snap={158}>{dash.milestones.slice(0, 6).map((m) => <MilestoneCard key={m.id} m={m as never} />)}{dash.milestones.length > 6 ? <SeeAllCard label="Milestones" count={dash.milestones.length} width={158} onPress={() => router.push('/list/milestones' as never)} /> : null}</Rail>
        </SectionBand>
      ) : null}

      {dash.goalsBehind.length ? (
        <SectionBand hue="violet">
          <SectionBanner title="Behind on goals" sub="Members against the pace they need" hue="violet" onPress={() => router.push('/list/goals' as never)} />
          <PaceRows rows={dash.goalsBehind.slice(0, 4)} />
          {dash.goalsBehind.length > 4 ? (
            <Pressable accessibilityRole="button" accessibilityLabel={'See all ' + dash.goalsBehind.length + ' members behind on goals'} onPress={() => router.push('/list/goals' as never)} style={{ height: 52, borderRadius: 26, marginTop: 12, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{'See all ' + dash.goalsBehind.length}</Text>
            </Pressable>
          ) : null}
        </SectionBand>
      ) : null}

    </ScreenShell>
  );
}
