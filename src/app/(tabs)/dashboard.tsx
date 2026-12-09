import React, { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById, useRepo, useStore } from '@/state/store';
import { Avatar, Button, Card, Rail, Txt } from '@/ui/primitives';
import { CardEdge } from '@/ui/Glass';
import { ScreenShell } from '@/ui/Shell';
import { NewMembersDeck } from '@/components/memberCards';
import { TodoList, TodoRow } from '@/components/todayCards';
import { Celebrate, SectionBand, SectionBanner } from '@/components/SectionBanner';
import {
  GroupCard, MilestoneCard, PaceRows, PtActionCard, SeeAllCard, ThreadRow, ViewAllButton,
} from '@/components/dashboardCards';
import { weekDots } from '@/features/dashboard/pulse';
import { HomeTop } from '@/components/HomeTops';
import type { Member } from '@/mock/data';

// Home. The day first: four numbers, the sessions to mark and what is waiting on the trainer. Then the PT members as numbers with a trend (the same rows the member Progress
// page uses), who showed up this week, the members to watch, and the sections that were already here: assessments, replies, new members, milestones and goals behind.
// One heading for every section of Home: the title with a count, a line under it, and "See all" on the right when there is a longer list. The same size and spacing for all of them.
function Block({ title, sub, count, onPress, children }: { title: string; sub?: string; count?: number; onPress?: () => void; children?: React.ReactNode }) {
  return (
    <View style={{ marginTop: 28 }}>
      <View style={{ marginBottom: 12, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 28, letterSpacing: -0.5, color: c.ink }}>{title}</Text>
            {count ? <View style={{ minWidth: 26, height: 22, borderRadius: 11, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface2 }}><Text style={{ fontFamily: font.geist600, fontSize: 12.5, lineHeight: 17, color: c.muted }}>{count}</Text></View> : null}
          </View>
          {sub ? <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{sub}</Text> : null}
        </View>
        {onPress ? (
          <Pressable accessibilityRole="button" accessibilityLabel={'See all, ' + title} onPress={onPress} hitSlop={6} style={{ minHeight: 40, justifyContent: 'center' }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.accent }}>See all</Text>
          </Pressable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
const word = (d: number) => (d > 0 ? 'Up ' + d : d < 0 ? 'Down ' + Math.abs(d) : 'No change');

function ShowedUp({ pt }: { pt: Member[] }) {
  const rows = pt.map((m) => ({ m, dots: weekDots(m) })).sort((a, b) => b.dots.filter((d) => d === 'missed').length - a.dots.filter((d) => d === 'missed').length).slice(0, 4);
  const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return (
    <Block title="Who showed up this week" sub="PT members, the ones missing sessions first" onPress={() => router.navigate('/members')}>
      <Card pad={0}>
        <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 120 }} />
          <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between' }}>{DAYS.map((d, i) => <Text key={i} style={{ width: 20, textAlign: 'center', fontFamily: font.geist500, fontSize: 12, lineHeight: 16, color: c.muted }}>{d}</Text>)}</View>
        </View>
        {rows.map(({ m, dots }) => (
          <View key={m.id} accessible accessibilityLabel={m.name + ', ' + dots.filter((d) => d === 'in').length + ' sessions this week'} style={{ minHeight: 60, paddingHorizontal: 16, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: c.line }}>
            <View style={{ width: 120, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar name={m.name} size={36} />
              <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.ink }}>{m.name.split(' ')[0]}</Text>
            </View>
            <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between' }}>
              {dots.map((d, i) => <View key={i} style={{ width: 20, alignItems: 'center' }}><View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: d === 'in' ? c.good : 'transparent', borderWidth: d === 'in' ? 0 : 1.5, borderColor: d === 'missed' ? c.amber : c.chipLine }} /></View>)}
            </View>
          </View>
        ))}
        <CardEdge radius={24} />
      </Card>
    </Block>
  );
}

export default function Dashboard() {
  const { dash, isEmpty, members, inProg } = useRepo();
  const { done, journey } = useStore();
  const stage = journey; // First day, Needs assessment, Needs plans, Running sessions or Established
  const fresh = members.filter((x) => x.footer.startsWith('Joined')).map((x) => x.id);
  const scroll = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const ys = useRef<Record<string, number>>({});
  const mark = (k: string) => ({ onLayout: (e: { nativeEvent: { layout: { y: number } } }) => (ys.current[k] = e.nativeEvent.layout.y) });
  const jump = (k: string) => scroll.current?.scrollTo?.({ y: Math.max(0, (ys.current[k] ?? 0) - 90), animated: true });

  const sessions = [...dash.carried, ...dash.today];
  const toMark = sessions.filter((s) => !done[s.memberId]).length;
  const pt = members.filter((m) => m.pt);
  const toAssessN = dash.reassessments.filter((r) => r.kind.startsWith('First')).length;
  const needPlanN = members.filter((m) => !m.plan).length;
  const stageSub = stage === 'Members assigned' ? members.length + ' members were assigned to you' : stage === 'Needs assessment' ? toAssessN + (toAssessN === 1 ? ' member needs' : ' members need') + ' a first assessment' : stage === 'Needs plans' ? needPlanN + (needPlanN === 1 ? ' member is' : ' members are') + ' waiting for a plan' : null;
  const sub = stageSub ? stageSub : isEmpty ? 'You are all caught up' : sessions.length + (sessions.length === 1 ? ' session today' : ' sessions today') + (toMark ? ', ' + toMark + ' need marking' : ', all marked');

  // Assessments as swipeable cards, the most needed one first: first assessments, then overdue, then reassessments. While first assessments are waiting only they show.
  const rowOf = (r: (typeof dash.reassessments)[number]) => ({ memberId: r.memberId, line: r.last, status: r.status, tone: r.tone === 'warn' ? ('warn' as const) : ('good' as const) });
  const firstG = { title: 'First assessment', sub: 'New members, none done yet', tint: c.accent, rows: dash.reassessments.filter((r) => r.kind.startsWith('First')).map(rowOf) };
  const reRows = [...dash.reassessments.filter((r) => !r.kind.startsWith('First') && r.tone === 'warn'), ...dash.reassessments.filter((r) => !r.kind.startsWith('First') && r.tone !== 'warn')].map(rowOf);
  const reG = { title: 'Reassessments', sub: 'Overdue first, then due soon', tint: c.good, rows: reRows };
  const early = stage === 'Members assigned' || stage === 'Needs assessment'; // nobody has been assessed yet, so there is nothing to reassess
  const assessGroups = (early ? [firstG] : [firstG, reG]).filter((g) => g.rows.length);
  const assessUrgent = firstG.rows.length > 0 || dash.reassessments.some((r) => !r.kind.startsWith('First') && r.tone === 'warn'); // urgent ones sit right under the numbers, the rest further down
  const assessCount = assessGroups.reduce((n, g) => n + g.rows.length, 0);
  // Everything waiting on the trainer: plan requests, goals to set, diets to approve, members with no plan.
  const first = (id: string) => memberById(id).name.split(' ')[0];
  const rest = (s: string) => { const t = s.includes(', ') ? s.slice(s.indexOf(', ') + 2) : s; return t.charAt(0).toUpperCase() + t.slice(1); };
  const ago = (t: string) => t.replace(/ h$/, ' hours ago').replace(/ d$/, ' day ago').replace(/^1 hours/, '1 hour');
  const todo: TodoRow[] = [
    ...dash.requests.map((r) => ({ id: 'rq' + r.id, title: first(r.memberId) + ' requested a ' + r.tag.toLowerCase() + ' change', sub: ago(r.time).replace(/^./, (x) => x.toUpperCase()) + '. “' + r.quote + '”', what: 'a change to review', memberId: r.memberId, route: '/member/' + r.memberId, action: 'Review', type: 'request' as TodoRow['type'] })),
    ...dash.pending.filter((p) => p.title !== 'Give a plan' && inProg(p.memberId)).map((p) => ({ id: p.id, title: p.icon === 'target' ? first(p.memberId) + ' needs a goal' : first(p.memberId) + '’s diet is ready', sub: p.icon === 'target' ? rest(p.sub) : rest(p.sub) + '. Approve it to share.', what: p.icon === 'target' ? 'a goal' : 'a diet plan to approve', memberId: p.memberId, route: p.route, action: p.icon === 'target' ? 'Set' : 'Review', type: (p.icon === 'target' ? 'goal' : 'plan') as TodoRow['type'] })),
    ...members.filter((m) => !m.plan).map((m) => ({ id: 'np' + m.id, title: first(m.id) + ' needs a plan', sub: rest(m.name + ', ' + m.footer), what: 'a plan', memberId: m.id, route: '/draft?m=' + m.id, action: 'Draft', type: 'plan' as TodoRow['type'] })),
  ];

  const todoShown = stage === 'Needs plans' ? todo.filter((r) => r.type !== 'request') : todo;
  const live = stage === 'Running sessions' || stage === 'Established';
  // Established shows everything, in one scroll: the day first, then retention, then the wins.
  const isToday = true;
  const isRet = live;
  const showAssess = stage !== 'Needs plans' && assessGroups.length > 0;
  const onlyOne = assessGroups.length === 1;
  const reOverdue = dash.reassessments.filter((r) => !r.kind.startsWith('First') && r.tone === 'warn').length;
  const assessTitle = firstG.rows.length ? (early ? 'Who needs an assessment' : onlyOne ? 'First assessments' : 'Assessments') : 'Reassessments';
  const assessSub = firstG.rows.length
    ? (onlyOne ? firstG.rows.length + (firstG.rows.length === 1 ? ' member' : ' members') + ' with no assessment yet' : firstG.rows.length + ' first, ' + reRows.length + ' reassessments')
    : reOverdue + ' overdue, ' + (reRows.length - reOverdue) + ' due soon';
  const assessBlock = showAssess ? (
    <View {...mark('reassess')}>
      <SectionBand hue="orange">
        <SectionBanner title={assessTitle} sub={assessSub} hue="orange" onPress={() => router.push('/list/reassess' as never)} />
        {onlyOne ? <GroupCard bare g={assessGroups[0]} to="/list/reassess" action="Start" /> : <Rail snap={320}>{assessGroups.map((g) => <GroupCard key={g.title} g={g} to="/list/reassess" tint={g.tint} action="Start" />)}</Rail>}
      </SectionBand>
    </View>
  ) : null;

  return (
    <ScreenShell title="Home" sub={sub} scrollRef={scroll}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 2 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink }}>{stage === 'Members assigned' ? 'Welcome, Vikram' : isEmpty ? 'Nothing to do right now' : greet() + ', Vikram'}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{sub}</Text>
      </View>
      </View>

      {isEmpty && stage === 'Established' ? (
        <View style={{ alignItems: 'center', paddingTop: 40, gap: 12 }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: c.goodFill, alignItems: 'center', justifyContent: 'center' }}><Check size={32} color={c.good} /></View>
          <Txt variant="h1" style={{ marginTop: 8 }}>You are all caught up</Txt>
          <Txt variant="sub" style={{ textAlign: 'center', maxWidth: 300 }}>
            PT members with a session to mark stay here until you do. Floor members are one search away.
          </Txt>
          <Button label="Find a member" kind="white" onPress={() => router.navigate('/members')} style={{ marginTop: 8 }} />
        </View>
      ) : (!isEmpty || stage !== 'Established') ? <HomeTop stage={stage} /> : null}


      {early ? assessBlock : null}

      {live && isToday && sessions.length > 0 ? (
        <View {...mark('carried')}>
          <Block title="Sessions to mark" count={sessions.length} sub="Waiting on you" onPress={() => router.push('/list/sessions' as never)}>
            <Rail snap={330}>{sessions.slice(0, 5).map((p) => <PtActionCard key={p.memberId} p={p} />)}</Rail>
          </Block>
        </View>
      ) : null}

      {live && assessUrgent ? assessBlock : null}

      {isToday && stage !== 'Members assigned' && stage !== 'Needs assessment' && todoShown.length ? (
        <View {...mark('todo')}>
          <Block title="To do" count={todoShown.length} sub="Plans, goals and requests waiting on you">
            <TodoList rows={todoShown} />
          </Block>
        </View>
      ) : null}

      {!early && !assessUrgent ? assessBlock : null}



      {isRet && dash.floor.length ? (
        <View {...mark('watch')}>
          <Block title="Members to watch" sub="Gone quiet, packs ending, no PT pack">
            {dash.floor.length === 1 ? <GroupCard bare g={dash.floor[0]} /> : <Rail snap={320}>{dash.floor.map((g) => <GroupCard key={g.id} g={g} tint={g.title === 'Gone quiet' ? c.amber : g.title === 'Checked in, no PT' ? c.good : c.accent} />)}</Rail>}
          </Block>
        </View>
      ) : null}

      {stage === 'Established' && isToday && dash.replies.length ? (
        <View {...mark('replies')}>
          <Block title="Needs a reply" sub="Unread and waiting on you" onPress={() => router.navigate('/chat')}>
            <Card pad={0}>
              <View style={{ paddingHorizontal: 16 }}>
                {dash.replies.slice(0, 4).map((t) => <ThreadRow key={t.id} t={t} />)}
              </View>
            </Card>
          </Block>
        </View>
      ) : null}

      {stage === 'Established' && isRet && dash.milestones.length ? (
        <SectionBand hue="gold" backdrop={<Celebrate hue="gold" />}>
          <SectionBanner title="Milestones" sub="Good news to cheer" hue="gold" onPress={() => router.push('/list/milestones' as never)} />
          <Rail snap={158}>{dash.milestones.slice(0, 6).map((m) => <MilestoneCard key={m.id} m={m as never} />)}{dash.milestones.length > 6 ? <SeeAllCard label="Milestones" count={dash.milestones.length} width={158} onPress={() => router.push('/list/milestones' as never)} /> : null}</Rail>
        </SectionBand>
      ) : null}
    </ScreenShell>
  );
}
