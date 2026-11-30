import React, { useRef } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById, useRepo, useStore } from '@/state/store';
import { Button, Card, Rail, Section, Txt } from '@/ui/primitives';
import { ScreenShell } from '@/ui/Shell';
import { NewMembersDeck } from '@/components/memberCards';
import { DashboardHero } from '@/components/DashboardHero';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TodoList, TodoRow, WeekStrip } from '@/components/todayCards';
import { Celebrate, SectionBand, SectionBanner } from '@/components/SectionBanner';
import {
  GroupCard, MilestoneCard, PaceRows, PtActionCard, SeeAllCard, ThreadRow, ViewAllButton,
} from '@/components/dashboardCards';

export default function Dashboard() {
  const { dash, isEmpty, members, inProg } = useRepo();
  const fresh = members.filter((x) => x.footer.startsWith('Joined')).map((x) => x.id);
  const { programId } = useStore();
  const ins = useSafeAreaInsets();
  const scroll = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const ys = useRef<Record<string, number>>({});
  const mark = (k: string) => ({ onLayout: (e: { nativeEvent: { layout: { y: number } } }) => (ys.current[k] = e.nativeEvent.layout.y) });

  const sessions = [...dash.carried, ...dash.today];
  const sub = isEmpty
    ? 'You are all caught up'
    : programId === 'iw'
      ? 'Two PT members to see today'
      : `${sessions.length} to do${dash.carried.length ? `, ${dash.carried.length} carried over` : ''}`;

  // Everything waiting on the trainer: plans to approve, goals to set, members with no plan, members with no assessment yet.
  // Assessments in one section: first assessments, then reassessments that are overdue, then the ones coming up.
  const rowOf = (r: (typeof dash.reassessments)[number]) => ({ memberId: r.memberId, line: r.last, status: r.status, tone: r.tone === 'warn' ? ('warn' as const) : ('good' as const) });
  const assessGroups = [
    { title: 'First assessment', sub: 'New members, none done yet', tint: c.accent, rows: dash.reassessments.filter((r) => r.kind.startsWith('First')).map(rowOf) },
    { title: 'Overdue', sub: 'Past the date, oldest first', tint: c.amber, rows: dash.reassessments.filter((r) => !r.kind.startsWith('First') && r.tone === 'warn').map(rowOf) },
    { title: 'Coming up', sub: 'Due in the next few days', tint: c.good, rows: dash.reassessments.filter((r) => !r.kind.startsWith('First') && r.tone !== 'warn').map(rowOf) },
  ].filter((g) => g.rows.length);
  // Personal wording: the member's first name leads the title, the detail goes underneath.
  const first = (id: string) => memberById(id).name.split(' ')[0];
  const rest = (sub: string) => { const t = sub.includes(', ') ? sub.slice(sub.indexOf(', ') + 2) : sub; return t.charAt(0).toUpperCase() + t.slice(1); };
  const ago = (t: string) => t.replace(/ h$/, ' hours ago').replace(/ d$/, ' day ago').replace(/^1 hours/, '1 hour');
  const todo: TodoRow[] = [
    ...dash.requests.map((r) => ({ id: 'rq' + r.id, title: first(r.memberId) + ' requested a ' + r.tag.toLowerCase() + ' change', sub: ago(r.time).replace(/^./, (x) => x.toUpperCase()) + '. “' + r.quote + '”', what: 'a change to review', memberId: r.memberId, route: '/member/' + r.memberId, action: 'Review', type: 'request' as TodoRow['type'] })),
    ...dash.pending.filter((p) => p.title !== 'Give a plan' && inProg(p.memberId)).map((p) => ({ id: p.id, title: p.icon === 'target' ? first(p.memberId) + ' needs a goal' : first(p.memberId) + '’s diet is ready', sub: p.icon === 'target' ? rest(p.sub) : rest(p.sub) + '. Approve it to share.', what: p.icon === 'target' ? 'a goal' : 'a diet plan to approve', memberId: p.memberId, route: p.route, action: p.icon === 'target' ? 'Set' : 'Review', type: (p.icon === 'target' ? 'goal' : 'plan') as TodoRow['type'] })),
    ...members.filter((m) => !m.plan).map((m) => ({ id: 'np' + m.id, title: first(m.id) + ' needs a plan', sub: rest(m.name + ', ' + m.footer), what: 'a plan', memberId: m.id, route: '/draft?m=' + m.id, action: 'Draft', type: 'plan' as TodoRow['type'] })),
  ];

  return (
    <ScreenShell title={isEmpty ? 'Nothing to do right now' : 'Dashboard'} sub={sub} scrollRef={scroll}>
      <DashboardHero bleed={ins.top + 8 + 56 + 12} tag="On the floor now" text="See who has checked in" onPress={() => router.navigate('/members')} />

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

      {sessions.length > 0 ? (
        <View {...mark('carried')}>
          <View style={{ marginTop: 8 }}>
            <View accessibilityRole="header" style={{ alignItems: 'center', marginBottom: 12, gap: 6 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 24, lineHeight: 28, color: c.ink, textAlign: 'center' }}>Sessions to Mark</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted, textAlign: 'center' }}>{sessions.length + (sessions.length === 1 ? ' member' : ' members') + ' waiting on you'}</Text>
            </View>
            <Rail snap={330}>{sessions.slice(0, 5).map((p) => <PtActionCard key={p.memberId} p={p} />)}</Rail>
            {sessions.length > 3 ? <ViewAllButton solid label="sessions to mark" count={sessions.length} onPress={() => router.push('/list/sessions' as never)} /> : null}
          </View>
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

      {dash.reassessments.length ? (
        <View {...mark('reassess')}>
          <SectionBand hue="orange">
            <SectionBanner title="Assessments" sub={dash.reassessments.length + ' due, first assessments and reassessments'} hue="orange" onPress={() => router.push('/list/reassess' as never)} />
            <Rail snap={320}>{assessGroups.map((g) => <GroupCard key={g.title} g={g} to="/list/reassess" tint={g.tint} action="Start" />)}</Rail>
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
          <PaceRows rows={dash.goalsBehind} />
        </SectionBand>
      ) : null}

    </ScreenShell>
  );
}
