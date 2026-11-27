import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { c } from '@/theme/tokens';
import { memberById, useRepo, useStore } from '@/state/store';
import { Button, Card, Rail, Section, Txt } from '@/ui/primitives';
import { ScreenShell } from '@/ui/Shell';
import { CategoryTiles, FloorBanner, NewMembersDeck } from '@/components/memberCards';
import { SlippingList, TodoList, TodoRow, WeekStrip } from '@/components/todayCards';
import { NoteField } from '@/ui/Field';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { Celebrate, SectionBand, SectionBanner } from '@/components/SectionBanner';
import {
  DateCard, MilestoneCard, PaceRows, PtActionCard, RequestCard, ThreadRow,
} from '@/components/dashboardCards';

export default function Dashboard() {
  const { dash, isEmpty, members, inProg } = useRepo();
  const fresh = members.filter((x) => x.footer.startsWith('Joined')).map((x) => x.id);
  const { programId, showToast, done } = useStore();
  const scroll = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const ys = useRef<Record<string, number>>({});
  const mark = (k: string) => ({ onLayout: (e: { nativeEvent: { layout: { y: number } } }) => (ys.current[k] = e.nativeEvent.layout.y) });
  const go = (k: string) => scroll.current?.scrollTo({ y: (ys.current[k] ?? 0) + 120, animated: true });
  const [nudge, setNudge] = useState<string | null>(null);
  const [note, setNote] = useState('');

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
  const slipping = dash.atRisk.map((r) => ({ id: r.id, memberId: r.memberId, line: r.chips[0] }));
  const openNudge = (id: string) => {
    setNote('Hi ' + memberById(id).name.split(' ')[0] + ', I have not seen you at the gym this week. Want to pick a slot for tomorrow? Coach Vikram');
    setNudge(id);
  };

  return (
    <ScreenShell title={isEmpty ? 'Nothing to do right now' : 'Dashboard'} sub={sub} scrollRef={scroll}>
      <View style={{ marginTop: 4 }}>
        {!isEmpty ? (
          <CategoryTiles
            items={[
              { key: 'replies', title: 'Replies', sub: dash.replies.length + ' unread', n: dash.replies.length, kind: 'chat', color: '#4C82F7', onPress: () => go('replies') },
              { key: 'reassess', title: 'Reassess', sub: dash.reassessments.length + ' due', n: dash.reassessments.length, kind: 'bars', color: '#8C7DFF', onPress: () => go('reassess') },
              { key: 'requests', title: 'Requests', sub: dash.requests.length + ' waiting', n: dash.requests.length, kind: 'swap', color: '#5AA8F5', onPress: () => go('requests') },
              { key: 'sessions', title: 'Sessions', sub: sessions.length + ' to mark today', n: sessions.length, kind: 'dumbbell', color: '#3CCB9A', onPress: () => go('carried') },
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

      {todo.length ? (
        <Section title="To do" sub={todo.length + (todo.length === 1 ? ' job' : ' jobs') + ' waiting on you'}>
          <TodoList rows={todo} />
        </Section>
      ) : null}

      {slipping.length ? (
        <Section title="Slipping" sub="No workout in 7 days. A nudge sends a short note you can edit.">
          <SlippingList rows={slipping} onNudge={openNudge} />
        </Section>
      ) : null}

      {!isEmpty ? (
        <Section title="Your week">
          <WeekStrip trained={Math.max(members.length - slipping.length - 1, 0)} total={members.length} replied="92%" streak={6} />
        </Section>
      ) : null}

      {sessions.length > 0 ? (
        <View {...mark('carried')}>
          <Section title="Sessions to mark">
            <Rail snap={320}>{sessions.map((p) => <PtActionCard key={p.memberId} p={p} />)}</Rail>
          </Section>
        </View>
      ) : null}

      {dash.requests.length ? (
        <View {...mark('requests')}>
          <SectionBand hue="blue">
            <SectionBanner title="Plan change requests" sub={dash.requests.length + (dash.requests.length === 1 ? ' member is' : ' members are') + ' asking for a change'} hue="blue" onPress={() => router.navigate('/plans')} />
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
          <SectionBand hue="orange">
            <SectionBanner title="Reassessments" sub={dash.reassessments.length + ' due, overdue first'} hue="orange" onPress={() => router.navigate('/members')} />
            <Rail snap={264}>{dash.reassessments.map((r) => <DateCard key={r.id} r={r} />)}</Rail>
          </SectionBand>
        </View>
      ) : null}


      {dash.goalsBehind.length ? (
        <SectionBand hue="violet">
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

      <Sheet visible={nudge !== null} onClose={() => setNudge(null)}>
        <SheetTitle title={nudge ? 'Nudge ' + memberById(nudge).name.split(' ')[0] : 'Nudge'} sub="This goes to their chat. Edit it if you like." onClose={() => setNudge(null)} />
        <View style={{ paddingHorizontal: 16, gap: 12, paddingBottom: 8 }}>
          <NoteField value={note} onChangeText={setNote} accessibilityLabel="Nudge message" minHeight={120} />
          <Button label="Send nudge" kind="white" height={56} disabled={!note.trim()} onPress={() => { const n = nudge ? memberById(nudge).name.split(' ')[0] : ''; setNudge(null); showToast('Nudge sent to ' + n); }} />
        </View>
      </Sheet>
    </ScreenShell>
  );
}
