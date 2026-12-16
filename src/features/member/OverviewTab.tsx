import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Check, ClipboardList, Dumbbell, Utensils, Trophy } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import type { Member } from '@/mock/data';
import type { Request } from '@/mock/data';
import type { Activity } from '@/mock/activity';
import { WEEK_TARGET, type Story } from '@/mock/memberStory';
import { useStore } from '@/state/store';
import { Big, Box, Eyebrow, FLAME, Mini, Rule, Sect, Segs, Small, Tag, Title } from './parts';
import { MAIN_TRENDS, TrendRows, TrendList, otherTrendsFor } from './TrendCards';

type Pack = { markedDone: number; packLeft: number; packTotal: number; pendingCount: number; next?: { no: number; focus: string; when: string } };
export type OverviewProps = {
  m: Member; story: Story; act: Activity; pack: Pack; reqs: Request[]; due: { day: string; month: string; status: string; tone: string } | undefined; firstTime: boolean;
  onReview: (r: Request) => void;
};

// One thing that needs the trainer: an icon tile, what it is, and one button.
function Task({ icon, tint, title, sub, button, last }: { icon: React.ReactNode; tint: string; title: string; sub: string; button: React.ReactNode; last?: boolean }) {
  return (
    <>
      <View style={{ minHeight: 72, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>{icon}</View>
        <View style={{ flex: 1 }}>
          <Title>{title}</Title>
          <Small>{sub}</Small>
        </View>
        {button}
      </View>
      {last ? null : <Rule />}
    </>
  );
}

const Dot = ({ on, now, kept }: { on?: boolean; now?: boolean; kept?: boolean }) => (
  <View style={{ flex: 1, aspectRatio: 1, maxWidth: 22, borderRadius: 11, backgroundColor: now ? (kept ? FLAME : 'transparent') : on ? FLAME : 'transparent', borderWidth: now ? 2 : on ? 0 : 1.5, borderColor: now ? FLAME : c.chipLine, borderStyle: !now && !on ? 'dashed' : 'solid' }} />
);

function BadgeDot({ b, size = 48 }: { b: Story['badges'][number]; size?: number }) {
  const on = !!b.earned;
  return (
    <View accessible accessibilityLabel={b.title + (on ? ', earned ' + b.earned : b.need ? ', ' + b.have + ' of ' + b.need : ', locked')} style={{ width: 60, alignItems: 'center', gap: 4 }}>
      <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? FLAME : 'transparent', borderWidth: on ? 0 : 2, borderStyle: 'dashed', borderColor: c.chipLine }}>
        <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: on ? '#1A1208' : c.muted }}>{b.short}</Text>
      </View>
      <Text numberOfLines={2} style={{ fontFamily: font.geist400, fontSize: 11, lineHeight: 15, textAlign: 'center', color: c.muted }}>{b.title}</Text>
    </View>
  );
}

export function OverviewTab({ m, story, act, pack, reqs, due, firstTime, onReview }: OverviewProps) {
  const { showToast, done } = useStore();
  const [allBadges, setAllBadges] = useState(false);
  const first = m.name.split(' ')[0];
  const st = story.stage;
  const locked = st === 'paused' || st === 'expired';
  const fresh = st === 'start';
  const s = story.streak;
  const deltaPct = Math.round(story.paceDelta * 100);
  const expected = Math.min(1, 0.8 * (m.week / m.weeks));

  // ---- what needs the trainer, as a list that is always fully visible
  const rows: { k: string; n: React.ReactElement }[] = [];
  const marked = !!done[m.id];
  if (m.pt && pack.next && !marked && !locked) rows.push({ k: 'sess', n: <Task key="sess" icon={<Dumbbell size={19} color={FLAME} />} tint="rgba(242,153,74,0.18)" title={'Session ' + pack.next.no + ', ' + pack.next.focus} sub={pack.next.when} button={<Mini label="Mark done" a11y={'Mark session ' + pack.next.no + ' done'} onPress={() => router.push(('/sessions/' + m.id + '?mark=done'))} />} /> } as never);
  if (!locked) reqs.forEach((r) => rows.push({ k: r.id, n: <Task key={r.id} icon={r.tag === 'Diet plan' ? <Utensils size={19} color={c.accent} /> : <Dumbbell size={19} color={c.accent} />} tint={c.accentFill} title={r.tag + ' change asked'} sub={first + ' asked ' + r.time + ' ago'} button={<Mini kind="grey" label="Review" onPress={() => onReview(r)} />} /> }));
  if (due && !locked && !fresh) rows.push({ k: 'due', n: <Task key="due" icon={<ClipboardList size={19} color={FLAME} />} tint="rgba(242,153,74,0.18)" title={(firstTime ? 'First assessment due ' : 'Reassessment due ') + due.day + ' ' + due.month} sub={due.status} button={<Mini kind="grey" label={firstTime ? 'Assess' : 'Reassess'} onPress={() => router.push((firstTime ? '/assess?m=' + m.id + '&kind=workout' : '/reassess?m=' + m.id) as never)} />} /> } as never);
  const list = rows;

  const weekDays = (m.plan && m.plan.includes('3') ? [0, 2, 4] : [0, 1, 3, 4]).slice(0, 4);
  const todayIdx = 4;

  return (
    <View>
      {/* needs you */}
      {!fresh ? (
        <>
          <Eyebrow>Needs you</Eyebrow>
          {list.length ? (
            <Box pad={0}>{list.map((x, i) => React.cloneElement(x.n, { key: x.k, last: i === list.length - 1 } as never))}</Box>
          ) : (
            <Box><Small>{locked ? 'The membership is ' + (st === 'paused' ? 'paused' : 'expired') + ', so nothing is due.' : 'Nothing is waiting on you.'}</Small></Box>
          )}
        </>
      ) : null}

      {/* how they are doing, in the member's stage */}
      <Eyebrow>{fresh ? 'Get ' + first + ' started' : 'How ' + first + ' is doing'}</Eyebrow>
      {fresh ? (
        <Box pad={0}>
          <View style={{ padding: 16, gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Big value={story.steps.filter((x) => x.done).length + ' of 4'} size={28} />
              <Tag text="Getting started" tone="blue" />
            </View>
            <Segs n={4} done={story.steps.filter((x) => x.done).length} color={c.accent} />
          </View>
          <Rule />
          {story.steps.map((x, i) => {
            const nextIdx = story.steps.findIndex((y) => !y.done);
            const isNext = i === nextIdx;
            const go = () => {
              if (i === 0) router.push(('/assess?m=' + m.id + '&kind=workout') as never);
              else if (i === 1) showToast('Goal editor is next');
              else router.push(('/plan/new?kind=' + (i === 2 ? 'workout' : 'diet') + '&m=' + m.id) as never);
            };
            return (
              <React.Fragment key={x.k}>
                <View style={{ minHeight: 60, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: x.done ? c.goodFill : 'transparent', borderWidth: x.done ? 0 : 1.5, borderColor: c.chipLine }}>
                    {x.done ? <Check size={14} color={c.good} /> : null}
                  </View>
                  <Text style={{ flex: 1, fontFamily: x.done ? font.geist400 : font.geist600, fontSize: 15, lineHeight: 21, color: x.done ? c.muted : c.ink }}>{x.k}</Text>
                  {isNext ? <Mini label="Start" a11y={'Start ' + x.k} onPress={go} /> : null}
                </View>
                {i < story.steps.length - 1 ? <Rule /> : null}
              </React.Fragment>
            );
          })}
        </Box>
      ) : locked ? (
        <Box style={{ gap: 6 }}>
          <Tag text={st === 'paused' ? 'Paused' : 'Expired'} tone="grey" />
          <Title size={20}>{st === 'paused' ? 'Membership paused' : 'Membership expired'}</Title>
          <Small>{st === 'paused' ? 'Nothing is due. ' + first + '’s streak is frozen, not lost, and plans stay as they are.' : 'View only. ' + first + '’s plans and history stay readable.'}</Small>
        </Box>
      ) : (
        <Box style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Title size={22}>{st === 'behind' ? 'Behind by ' + Math.abs(deltaPct) + '%' : st === 'away' ? 'Away ' + story.awayDays + ' days' : st === 'goal' ? (m.goalDone >= 1 ? 'Goal reached' : 'Almost there') : deltaPct >= 3 ? 'Ahead of pace' : 'On pace'}</Title>
            <Tag text={st === 'behind' ? 'Behind' : st === 'away' ? 'Away' : st === 'goal' ? 'Goal' : deltaPct >= 3 ? 'Ahead by ' + deltaPct + '%' : 'On pace'} tone={st === 'behind' ? 'warn' : st === 'away' ? 'blue' : 'good'} />
          </View>
          {st === 'away' ? null : (
            <View style={{ height: 8, borderRadius: 4, backgroundColor: c.track }}>
              <View style={{ width: Math.min(100, Math.round((st === 'goal' ? Math.max(m.goalDone, 0.9) : m.goalDone) * 100)) + '%', height: 8, borderRadius: 4, backgroundColor: st === 'behind' ? c.amber : c.good }} />
              {st !== 'goal' ? <View style={{ position: 'absolute', left: Math.round(expected * 100) + '%', top: -4, width: 2, height: 16, borderRadius: 1, backgroundColor: c.ink }} /> : null}
            </View>
          )}
          <Small>{st === 'behind' || st === 'away' ? story.reason + '. ' + (st === 'away' && s.weeks > 0 ? 'A rest pass keeps the streak.' : m.goalLine + ', by 30 Nov.') : st === 'goal' ? m.goalLine + '. Set the next goal with ' + first + '.' : m.goalLine + ', by 30 Nov. The white tick is where ' + first + ' should be today.'}</Small>
          {st === 'behind' || st === 'away' ? <View style={{ alignSelf: 'flex-start' }}><Mini kind="grey" label={'Message ' + first} onPress={() => router.push(('/thread/' + m.id) as never)} /></View> : null}
          {st === 'goal' ? <View style={{ alignSelf: 'flex-start' }}><Mini label="Set the next goal" onPress={() => showToast('Goal editor is next')} /></View> : null}
          {st !== 'away' ? (
            <>
              <Rule />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => {
                  const planIdx = weekDays.indexOf(i);
                  const wasDone = planIdx >= 0 && planIdx < s.weekDone && i < todayIdx;
                  const today = i === todayIdx;
                  return (
                    <View key={i} style={{ alignItems: 'center', gap: 4 }}>
                      <Text style={{ fontFamily: font.geist400, fontSize: 11, lineHeight: 16, color: c.muted }}>{d}</Text>
                      <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: wasDone ? c.good : c.surface2, borderWidth: today ? 2 : 0, borderColor: c.ink }} />
                    </View>
                  );
                })}
              </View>
            </>
          ) : null}
        </Box>
      )}

      {/* the same trend cards as the Progress tab, smaller: weight, diet and workouts */}
      {!fresh ? (
        <>
          <Eyebrow>Trends</Eyebrow>
          <TrendList m={m} story={story} keys={MAIN_TRENDS} />
          <View style={{ height: 12 }} />
          <TrendRows m={m} story={story} keys={otherTrendsFor(m).slice(0, 2)} />
        </>
      ) : null}

      {/* streak */}
      {!fresh ? (
        <>
          <Eyebrow>Streak</Eyebrow>
          <Box style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
              <View>
                <Big value={String(s.weeks)} unit={s.weeks === 1 ? 'week' : 'weeks'} />
                <Small>{'A week counts at ' + WEEK_TARGET + ' of ' + WEEK_TARGET + ' sessions'}</Small>
              </View>
              <Tag text={s.frozen ? 'Frozen' : st === 'away' ? 'Rest pass in use' : s.weekDone + ' of ' + WEEK_TARGET + ' this week'} tone={s.frozen ? 'grey' : st === 'away' ? 'blue' : 'flame'} />
            </View>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {s.history.map((k, i) => <Dot key={i} on={k} />)}
              <Dot now kept={s.kept} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Small>12 weeks ago</Small>
              <Small>This week</Small>
            </View>
            <Small>{(s.toBadge > 0 ? s.toBadge + ' weeks to the ' + s.nextBadge + ' week badge. ' : '') + (st === 'away' ? 'A rest pass is covering the missed week.' : s.frozen ? 'The pause froze the streak.' : '1 rest pass a month, used automatically.')}</Small>
          </Box>
        </>
      ) : null}

      {/* the pack, or the visits */}
      {!fresh ? (
        <>
          <Eyebrow>{m.pt ? 'PT pack' : 'Visits'}</Eyebrow>
          {m.pt ? (
            <Box onPress={() => router.push(('/sessions/' + m.id) as never)} label={'PT pack, ' + pack.markedDone + ' of ' + pack.packTotal + ' done, open all sessions'} style={{ gap: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Big value={String(pack.markedDone)} unit={'of ' + pack.packTotal + ' done'} />
                <Tag text={story.packEnding && m.packEnds ? 'Ends ' + m.packEnds : pack.packLeft + ' left'} tone={story.packEnding ? 'warn' : 'grey'} />
              </View>
              <Segs n={pack.packTotal} done={pack.markedDone} warn={pack.pendingCount} />
              <Small>{(pack.pendingCount ? pack.pendingCount + (pack.pendingCount === 1 ? ' session is' : ' sessions are') + ' waiting for ' + first + ' to accept. ' : '') + (pack.next ? 'Next: Session ' + pack.next.no + ', ' + pack.next.when + '.' : 'No more sessions in this pack.')}</Small>
            </Box>
          ) : (
            <Box style={{ gap: 4 }}>
              <Big value={String(act.visitsMonth)} unit="visits this month" />
              <Small>{'Last visit ' + act.lastVisit}</Small>
            </Box>
          )}
        </>
      ) : null}

      {/* achievements */}
      {!fresh ? (
        <>
          <Sect title="Achievements" action={allBadges ? 'Show less' : 'All badges'} onAction={() => setAllBadges((v) => !v)} />
          <Box style={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Title>{story.badgesEarned + ' of ' + story.badges.length + ' earned'}</Title>
              {story.closest ? <Small>{'Closest: ' + story.closest.title + ', ' + story.closest.have + ' of ' + story.closest.need}</Small> : null}
            </View>
            {allBadges ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14, justifyContent: 'space-between' }}>
                {story.badges.map((b) => <View key={b.id} style={{ width: '20%', alignItems: 'center' }}><BadgeDot b={b} /></View>)}
              </View>
            ) : (
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                {[...story.badges.filter((b) => b.earned).slice(-4), ...(story.closest ? [story.closest] : [])].slice(0, 5).map((b) => <BadgeDot key={b.id} b={b} />)}
              </View>
            )}
          </Box>
        </>
      ) : null}

      {/* best lifts */}
      {!fresh && story.lifts.length ? (
        <>
          <Eyebrow>Best lifts</Eyebrow>
          <Box pad={0}>
            {story.lifts.map((l, i) => (
              <React.Fragment key={l.n}>
                <Pressable accessibilityRole="button" accessibilityLabel={l.n + ', ' + l.kg + ' kilos for ' + l.reps + ', ' + l.day} onPress={() => router.push(('/trend/lifts?m=' + m.id) as never)} style={{ minHeight: 64, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Title>{l.n}</Title>
                    <Small>{l.day}</Small>
                  </View>
                  {l.isNew ? <Tag text="New PR" tone="flame" /> : null}
                  <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{l.kg + ' kg x ' + l.reps}</Text>
                </Pressable>
                {i < story.lifts.length - 1 ? <Rule /> : null}
              </React.Fragment>
            ))}
          </Box>
        </>
      ) : null}
    </View>
  );
}
