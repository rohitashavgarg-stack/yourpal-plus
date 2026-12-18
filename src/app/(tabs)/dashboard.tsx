import React, { useRef, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { ArrowRight, Check, Users } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById, useRepo, useStore } from '@/state/store';
import { Avatar, Button, Card, Rail, Txt } from '@/ui/primitives';
import { CardEdge } from '@/ui/Glass';
import { ScreenShell, TopLeftGlow } from '@/ui/Shell';
import { NewMembersDeck } from '@/components/memberCards';
import { TodoList, TodoRow } from '@/components/todayCards';
import { Celebrate, SectionBand, SectionBanner } from '@/components/SectionBanner';
import {
  DateCard, GroupCard, MilestoneCard, PaceRows, PtActionCard, SeeAllCard, ThreadRow, ViewAllButton,
} from '@/components/dashboardCards';
import { weekDots } from '@/features/dashboard/pulse';
import { HomeTop } from '@/components/HomeTops';
import { Glow } from '@/features/member/TrendCards';
import type { Member } from '@/mock/data';
import { members as allMembers, programs } from '@/mock/data';

// Home. The day first: four numbers, the sessions to mark and what is waiting on the trainer. Then the PT members as numbers with a trend (the same rows the member Progress
// page uses), who showed up this week, the members to watch, and the sections that were already here: assessments, replies, new members, milestones and goals behind.
// One heading for every section of Home: the title with a count, a line under it, and "See all" on the right when there is a longer list. The same size and spacing for all of them.
// card: the block sits in one card with a soft glow from the top right corner, the way the member app's cards do (a flat fill, no gradient)
function Block({ title, sub, count, onPress, card, plain, glow, seeAllBottom, children }: { seeAllBottom?: boolean; glow?: string; title: string; sub?: string; count?: number; onPress?: () => void; card?: boolean; plain?: boolean; children?: React.ReactNode }) {
  return (
    <View style={card ? { marginTop: 14, borderRadius: 28, backgroundColor: c.card, padding: 16, overflow: 'hidden' } : plain ? { marginTop: 28, borderRadius: 24, backgroundColor: c.card, padding: 16, overflow: 'hidden' } : { marginTop: 28 }}>
      {card ? <Glow color={glow ?? c.accent} /> : null}
      <View style={{ marginBottom: 12, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 28, letterSpacing: -0.5, color: c.ink }}>{title}</Text>
            {count ? <View style={{ minWidth: 26, height: 22, borderRadius: 11, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface2 }}><Text style={{ fontFamily: font.geist600, fontSize: 12.5, lineHeight: 17, color: c.muted }}>{count}</Text></View> : null}
          </View>
          {sub ? <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{sub}</Text> : null}
        </View>
        {onPress && !seeAllBottom ? (
          <Pressable accessibilityRole="button" accessibilityLabel={'See all, ' + title} onPress={onPress} hitSlop={6} style={{ minHeight: 40, justifyContent: 'center' }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.accent }}>See all</Text>
          </Pressable>
        ) : null}
      </View>
      {children}
      {onPress && seeAllBottom ? (
        <Pressable accessibilityRole="button" accessibilityLabel={'See all, ' + title} onPress={onPress} hitSlop={6} style={({ pressed }) => ({ height: 50, borderRadius: 25, marginTop: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: c.greyFill, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', opacity: pressed ? 0.85 : 1 })}>
          <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.white }}>See all</Text>
        </Pressable>
      ) : null}
      {card ? <CardEdge radius={28} /> : plain ? <CardEdge radius={24} /> : null}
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

// Who is in the gym now: the floor drawn from a corner, a small label, one line and an arrow. It runs to the screen edges with no card, and opens the members.
function FloorBanner() {
  const [w, setW] = useState(0);
  const here = allMembers.filter((x) => x.checkedIn);
  if (!here.length) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={here.length + (here.length === 1 ? ' member is' : ' members are') + ' in the gym now, see who'}
      onPress={() => router.push('/list/floor' as never)}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{ marginHorizontal: -16, marginTop: 0, height: 180, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', gap: 8 }}
    >
      {w > 0 ? (
        <>
          <Image accessibilityIgnoresInvertColors accessibilityLabel="The gym from above at night" source={require('../../../assets/gym-night.webp')} resizeMode="cover" style={{ position: 'absolute', top: 0, left: Math.max(w - 537, w / 2 - 381), width: 537, height: 180 }} />
          <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0.3)', 'rgba(0,0,0,0.1)', 'rgba(0,0,0,0.4)']} locations={[0, 0.5, 1]} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 180 }} />
          <LinearGradient pointerEvents="none" colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.5)', 'rgba(0,0,0,0)']} locations={[0, 0.5, 1]} style={{ position: 'absolute', top: 30, left: 0, right: 0, height: 120 }} />
          <LinearGradient pointerEvents="none" colors={[c.bg, c.bg + '00']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 36 }} />
          <LinearGradient pointerEvents="none" colors={[c.bg + '00', c.bg]} style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 36 }} />
          <LinearGradient pointerEvents="none" colors={[c.bg, c.bg + '00']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 48 }} />
          <LinearGradient pointerEvents="none" colors={[c.bg + '00', c.bg]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: 48 }} />
        </>
      ) : null}
      <View style={{ height: 32, borderRadius: 16, paddingHorizontal: 14, backgroundColor: c.btn, justifyContent: 'center' }}>
        <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.white }}>In the gym now</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Text style={{ fontFamily: font.geist500, fontSize: 24, lineHeight: 32, letterSpacing: -0.6, color: c.ink }}>{here.length + (here.length === 1 ? ' member on your floor' : ' members on your floor')}</Text>
        <ArrowRight size={22} color={c.ink} />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {here.slice(0, 5).map((x, k) => (
          <View key={x.id} style={{ marginLeft: k ? -10 : 0, width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: c.bg, overflow: 'hidden', backgroundColor: c.bg }}><Avatar name={x.name} size={28} /></View>
        ))}
      </View>
    </Pressable>
  );
}

export default function Dashboard() {
  const { dash, isEmpty, members, inProg } = useRepo();
  const { done, journey, programId, showToast } = useStore();
  const stage = journey; // First day, Needs assessment, Needs plans, Running sessions or Established
  const fresh = members.filter((x) => x.footer.startsWith('Joined')).map((x) => x.id);
  const scroll = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const ys = useRef<Record<string, number>>({});
  const mark = (k: string) => ({ onLayout: (e: { nativeEvent: { layout: { y: number } } }) => (ys.current[k] = e.nativeEvent.layout.y) });
  const jump = (k: string) => scroll.current?.scrollTo?.({ y: Math.max(0, (ys.current[k] ?? 0) - 90), animated: true });

  const sessions = [...dash.carried, ...dash.today];
  const toMark = sessions.filter((s) => !done[s.memberId]).length;
  const pt = members.filter((m) => m.pt);
  const toAssessN = dash.reassessments.filter((r) => r.kind === 'Assessment').length;
  const needPlanN = members.filter((m) => !m.plan).length;
  const none = stage === 'No members yet'; // a trainer whose gym has not assigned anyone yet: Home has nothing to show
  const stageSub = none ? 'No members assigned yet' : stage === 'Members assigned' ? members.length + ' members were assigned to you' : stage === 'Needs assessment' ? toAssessN + (toAssessN === 1 ? ' member needs' : ' members need') + ' an assessment' : stage === 'Needs plans' ? needPlanN + (needPlanN === 1 ? ' member is' : ' members are') + ' waiting for a plan' : null;
  const sub = stageSub ? stageSub : isEmpty ? 'You are all caught up' : sessions.length + (sessions.length === 1 ? ' session today' : ' sessions today') + (toMark ? ', ' + toMark + ' need marking' : ', all marked');

  // the second greeting line is short enough to stay on one line at the title size
  const line2 = sub.replace(' sessions today, ', ' sessions, ').replace(' session today, ', ' session, ').replace(' need marking', ' to mark');
  // Assessments as swipeable cards, the most needed one first: first assessments, then overdue, then reassessments. While first assessments are waiting only they show.
  const rowOf = (r: (typeof dash.reassessments)[number]) => ({ memberId: r.memberId, line: r.last, status: r.status, tone: r.tone === 'warn' ? ('warn' as const) : ('good' as const) });
  // Once the first assessments are done, an overdue assessment is a job for the trainer, so it sits in To do. The Assessments section keeps the ones coming up.
  const early = stage === 'Members assigned' || stage === 'Needs assessment'; // nobody has been assessed yet, so there is nothing to reassess
  const overdueToDo = !early && stage !== 'Needs plans';
  const inTodo = (r: (typeof dash.reassessments)[number]) => overdueToDo && r.tone === 'warn';
  const firstG = { title: 'Assessment', sub: 'New members, none done yet', tint: c.accent, rows: dash.reassessments.filter((r) => r.kind === 'Assessment' && !inTodo(r)).map(rowOf) };
  const reRows = [...dash.reassessments.filter((r) => r.kind !== 'Assessment' && r.tone === 'warn' && !inTodo(r)), ...dash.reassessments.filter((r) => r.kind !== 'Assessment' && r.tone !== 'warn')].map(rowOf);
  const reG = { title: 'Reassessments', sub: 'Overdue first, then due soon', tint: c.good, rows: reRows };
  const assessGroups = (early ? [firstG] : [firstG, reG]).filter((g) => g.rows.length);
  const assessUrgent = firstG.rows.length > 0 || dash.reassessments.some((r) => r.kind !== 'Assessment' && r.tone === 'warn' && !inTodo(r)); // urgent ones sit right under the numbers, the rest further down
  const assessCount = assessGroups.reduce((n, g) => n + g.rows.length, 0);
  // Everything waiting on the trainer: plan requests, goals to set, diets to approve, members with no plan.
  const first = (id: string) => memberById(id).name.split(' ')[0];
  const rest = (s: string) => { const t = s.includes(', ') ? s.slice(s.indexOf(', ') + 2) : s; return t.charAt(0).toUpperCase() + t.slice(1); };
  const ago = (t: string) => t.replace(/ h$/, ' hours ago').replace(/^(\d+) d$/, (_x, n) => n + (n === '1' ? ' day ago' : ' days ago')).replace(/^1 hours/, '1 hour');
  const todo: TodoRow[] = ([
    ...dash.reassessments.filter(inTodo).map((r) => ({ id: 'as' + r.id, title: r.kind === 'Assessment' ? first(r.memberId) + ' needs an assessment' : first(r.memberId) + '’s ' + r.kind.toLowerCase().replace(/^r/, 'r') + ' is overdue', sub: r.status + '. ' + r.last, label: r.kind === 'Assessment' ? 'First assessment' : 'Reassessment', detail: r.status, what: 'an assessment', memberId: r.memberId, route: '/list/reassess', action: 'Start', type: 'assessment' as TodoRow['type'], age: parseInt(r.status.replace(/\D/g, ''), 10) || 0, late: true })),
    ...dash.requests.map((r) => ({ id: 'rq' + r.id, title: first(r.memberId) + ' requested a ' + r.tag.toLowerCase() + ' change', sub: ago(r.time).replace(/^./, (x) => x.toUpperCase()) + '. “' + r.quote + '”', label: r.tag + ' change request', detail: ago(r.time).replace(/^./, (x) => x.toUpperCase()), what: 'a change to review', memberId: r.memberId, route: '/member/' + r.memberId, action: 'Review', type: 'request' as TodoRow['type'], age: /d$/.test(r.time) ? parseInt(r.time, 10) : 0 })),
    ...dash.pending.filter((p) => p.title !== 'Give a plan' && inProg(p.memberId)).map((p) => ({ id: p.id, title: p.icon === 'target' ? first(p.memberId) + ' needs a goal' : first(p.memberId) + '’s diet is ready', sub: p.icon === 'target' ? rest(p.sub) : rest(p.sub) + '. Approve it to share.', label: p.icon === 'target' ? 'Goal to set' : 'Diet plan to approve', detail: rest(p.sub), what: p.icon === 'target' ? 'a goal' : 'a diet plan to approve', memberId: p.memberId, route: p.route, action: p.icon === 'target' ? 'Set' : 'Review', type: (p.icon === 'target' ? 'goal' : 'plan') as TodoRow['type'] })),
    ...members.filter((m) => !m.plan).map((m) => ({ id: 'np' + m.id, title: first(m.id) + ' needs a plan', sub: rest(m.name + ', ' + m.footer), label: 'Plan to draft', detail: rest(m.name + ', ' + m.footer), what: 'a plan', memberId: m.id, route: '/draft?m=' + m.id, action: 'Draft', type: 'plan' as TodoRow['type'] })),
  ] as TodoRow[]).sort((a, b) => (b.age ?? 0) - (a.age ?? 0));

  const todoShown = stage === 'Needs plans' ? todo.filter((r) => r.type !== 'request') : todo;
  const live = stage === 'Running sessions' || stage === 'Established';
  // Established shows everything, in one scroll: the day first, then retention, then the wins.
  const isToday = true;
  const isRet = live;
  const showAssess = stage !== 'Needs plans' && assessGroups.length > 0;
  const onlyOne = assessGroups.length === 1;
  const reOverdue = reRows.filter((r) => r.tone === 'warn').length;
  const assessTitle = firstG.rows.length ? (early ? 'Who needs an assessment' : onlyOne ? 'Assessments' : 'Assessments and reassessments') : 'Reassessments';
  const assessSub = firstG.rows.length
    ? (onlyOne ? firstG.rows.length + (firstG.rows.length === 1 ? ' member' : ' members') + ' with no assessment yet' : firstG.rows.length + ' assessments, ' + reRows.length + ' reassessments')
    : (reOverdue ? reOverdue + ' overdue, ' : '') + (reRows.length - reOverdue) + ' due soon';
  const assessBlock = showAssess ? (
    <View {...mark('reassess')}>
      {early ? (
        <SectionBand hue="orange">
          <SectionBanner title={assessTitle} sub={assessSub} hue="orange" onPress={() => router.push('/list/reassess' as never)} />
          {onlyOne ? <GroupCard bare g={assessGroups[0]} to="/list/reassess" action="Start" /> : <Rail snap={320}>{assessGroups.map((g) => <GroupCard key={g.title} g={g} to="/list/reassess" tint={g.tint} action="Start" />)}</Rail>}
        </SectionBand>
      ) : (
        <SectionBand hue="orange">
          <SectionBanner title={assessTitle} sub={assessSub} hue="orange" onPress={() => router.push('/list/reassess' as never)} />
          <Rail snap={280}>
            {dash.reassessments.filter((r) => !inTodo(r)).slice(0, 6).map((r) => <DateCard key={r.id} r={r} />)}
            {dash.reassessments.filter((r) => !inTodo(r)).length > 6 ? <SeeAllCard showLabel={false} label="Assessments" count={dash.reassessments.filter((r) => !inTodo(r)).length} width={150} onPress={() => router.push('/list/reassess' as never)} /> : null}
          </Rail>
        </SectionBand>
      )}
    </View>
  ) : null;

  const todoNode = isToday && stage !== 'Members assigned' && stage !== 'Needs assessment' && todoShown.length ? (
    <View {...mark('todo')}>
      <Block card title="To do" count={todoShown.length} sub="Waiting on you">
        <TodoList bare rows={todoShown} />
      </Block>
    </View>
  ) : null;
  const sessionsNode = () => (live && isToday && sessions.length > 0 ? (
    <View {...mark('carried')}>
      <Block seeAllBottom title="Sessions to mark" count={sessions.length} sub="Waiting on you" onPress={() => router.push('/list/sessions' as never)}>
        <Rail snap={330}>{sessions.slice(0, 5).map((p) => <PtActionCard key={p.memberId} p={p} />)}</Rail>
      </Block>
    </View>
  ) : null);
  const milestonesNode = stage === 'Established' && isRet && dash.milestones.length ? (
    <SectionBand hue="gold" backdrop={<Celebrate hue="gold" />}>
      <SectionBanner center title="Milestones" sub="Good news to cheer" hue="gold" />
      <Rail snap={158}>{dash.milestones.slice(0, 6).map((m) => <MilestoneCard key={m.id} m={m as never} />)}{dash.milestones.length > 6 ? <SeeAllCard label="Milestones" count={dash.milestones.length} width={158} onPress={() => router.push('/list/milestones' as never)} /> : null}</Rail>
    </SectionBand>
  ) : null;

  if (none) {
    return (
      <ScreenShell title="Home" sub={sub} scrollRef={scroll} backdrop={<TopLeftGlow />}>
        <View style={{ minHeight: 520, alignItems: 'center', justifyContent: 'center', gap: 32, paddingHorizontal: 8 }}>
          <View style={{ alignItems: 'center', gap: 2 }}>
            <Image accessibilityLabel="Your profile photo" source={require('../../../assets/person-1.jpg')} resizeMode="cover" style={{ width: 88, height: 88, borderRadius: 44, marginBottom: 16, backgroundColor: c.surface2 }} />
            <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 32, lineHeight: 42, letterSpacing: -1.2, color: c.muted, textAlign: 'center' }}>Welcome to</Text>
            <Text style={{ fontFamily: font.geist400, fontSize: 32, lineHeight: 42, letterSpacing: -1.2, color: c.muted, textAlign: 'center' }}><Text style={{ color: c.ink }}>{(programs.find((p) => p.id === programId)?.gym ?? 'your gym')}</Text>, Vikram</Text>
          </View>
          <View style={{ alignSelf: 'stretch', borderRadius: 24, backgroundColor: c.card, padding: 20, alignItems: 'center', gap: 16 }}>
            <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.accentFill, alignItems: 'center', justifyContent: 'center' }}><Users size={24} color={c.accent} /></View>
            <View style={{ alignItems: 'center', gap: 6 }}>
              <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 25, letterSpacing: -0.3, color: c.ink, textAlign: 'center' }}>No members assigned yet</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 21, color: c.muted, textAlign: 'center' }}>Your gym assigns members to you.</Text>
            </View>
            <Button label={'Ask ' + (programs.find((p) => p.id === programId)?.gym ?? 'your gym') + ' to assign members'} kind="white" onPress={() => showToast('Request sent to ' + (programs.find((p) => p.id === programId)?.gym ?? 'your gym'))} style={{ alignSelf: 'stretch' }} />
          </View>
        </View>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell title="Home" sub={sub} scrollRef={scroll} backdrop={<TopLeftGlow />}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 2 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 32, lineHeight: 42, letterSpacing: -1.2, color: c.muted }}>{stage === 'Members assigned' ? 'Welcome, Vikram' : isEmpty ? 'Nothing to do right now' : greet() + ', Vikram'}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 32, lineHeight: 42, letterSpacing: -1.2, color: c.muted }}><Text style={{ color: c.ink }}>{line2.includes(', ') ? line2.slice(0, line2.indexOf(', ')) : line2}</Text>{line2.includes(', ') ? line2.slice(line2.indexOf(', ')) : ''}</Text>
      </View>
      </View>

      {isEmpty && stage === 'Established' ? (
        <View style={{ alignItems: 'center', paddingTop: 40, gap: 12 }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: c.goodFill, alignItems: 'center', justifyContent: 'center' }}><Check size={32} color={c.good} /></View>
          <Txt variant="h1" style={{ marginTop: 8 }}>You are all caught up</Txt>
          <Txt variant="sub" style={{ textAlign: 'center', maxWidth: 300 }}>
            PT members with a session to mark stay here until you do. Non-PT members are one search away.
          </Txt>
          <Button label="Find a member" kind="white" onPress={() => router.navigate('/members')} style={{ marginTop: 8 }} />
        </View>
      ) : (!isEmpty || stage !== 'Established') ? <HomeTop stage={stage} /> : null}


      {isToday && stage !== 'Members assigned' ? <View {...mark('floor')}><FloorBanner /></View> : null}

      {early ? assessBlock : null}

      {todoNode}
      {sessionsNode()}
      {!early ? assessBlock : null}

      {isRet && dash.floor.length ? (
        <View {...mark('watch')}>
          <Block title="Members to watch" sub="Gone quiet, packs ending, no PT pack">
            {(() => {
              // Each reason keeps its heading. A member listed under two reasons shows once, and a reason with a single member joins one shared card ("Also worth a look") so no card is nearly empty.
              const seen = new Set<string>();
              const groups = dash.floor.map((g) => ({ ...g, rows: g.rows.filter((r) => (seen.has(r.memberId) ? false : (seen.add(r.memberId), true))) })).filter((g) => g.rows.length > 0);
              const solid = groups.filter((g) => g.rows.length > 1);
              const loose = groups.filter((g) => g.rows.length === 1).flatMap((g) => g.rows);
              const cards: { id: string; title: string; sub: string; rows: typeof loose; tint: string }[] = solid.map((g) => ({ id: g.id, title: g.title, sub: g.rows.length + ' members', rows: g.rows, tint: g.title === 'Gone quiet' ? c.amber : g.title === 'Checked in, no PT' ? c.good : c.accent }));
              if (loose.length) cards.push({ id: 'loose', title: 'Also worth a look', sub: loose.length + (loose.length === 1 ? ' member' : ' members'), rows: loose, tint: c.accent });
              return cards.length === 1 ? <GroupCard bare g={cards[0]} /> : <Rail snap={320}>{cards.map((g) => <GroupCard key={g.id} g={g} tint={g.tint} />)}</Rail>;
            })()}
          </Block>
        </View>
      ) : null}

      {fresh.length ? (
        <View {...mark('fresh')}>
          <Block title="New members" sub="Joined this week, swipe to see the next">
            <NewMembersDeck ids={fresh} />
          </Block>
        </View>
      ) : null}

      {milestonesNode}
      {stage === 'Established' && dash.goalsBehind.length ? (
        <View {...mark('behind')}>
          <SectionBand hue="violet">
            <SectionBanner title="Behind on goals" sub="Members against the pace they need" hue="violet" onPress={() => router.push('/list/goals' as never)} />
            <PaceRows rows={dash.goalsBehind.slice(0, 5)} />
          </SectionBand>
        </View>
      ) : null}
    </ScreenShell>
  );
}
