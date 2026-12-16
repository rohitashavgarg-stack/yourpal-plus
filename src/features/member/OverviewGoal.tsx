import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Check, Moon } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { CardEdge } from '@/ui/Glass';
import type { Member } from '@/mock/data';
import type { Story } from '@/mock/memberStory';
import { WeekForGoal } from './WeekForGoal';

const AMBER = '#E8A33D';

function Tag({ text, tone }: { text: string; tone: 'warn' | 'good' | 'blue' | 'grey' }) {
  const t = { warn: { fg: AMBER, bg: 'rgba(232,163,61,0.18)' }, good: { fg: c.good, bg: c.goodFill }, blue: { fg: c.accent, bg: c.accentFill }, grey: { fg: c.muted, bg: c.surface2 } }[tone];
  return <View style={{ flexShrink: 0, height: 28, borderRadius: 14, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: t.bg }}><Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: t.fg }}>{text}</Text></View>;
}

// The goal on the Overview, laid out as the New version does it: the goal name as the title with the status beside it, the bar with a tick where the member should be today,
// one line on why, the next step, then this week's days. A new member gets the four steps to get started; a paused or expired membership gets one quiet card.
export function OverviewGoal({ m, story, onSetGoal, auto, onAssign }: { m: Member; story: Story; onSetGoal: () => void; auto: boolean; onAssign?: (kind: 'workout' | 'diet') => void }) {
  const first = m.name.split(' ')[0];
  const st = story.stage;
  const s = story.streak;
  // the same rule as the goal card on Progress: the share done against the share of time used, so both cards always say the same state
  const expected = Math.min(1, m.week / m.weeks);
  const deltaPct = Math.round((m.goalDone - expected) * 100);
  const card = { borderRadius: 24, backgroundColor: c.card, padding: 16, gap: 12, overflow: 'hidden' as const };
  const T = ({ children, size = 20 }: { children: string; size?: number }) => <Text style={{ flexShrink: 1, fontFamily: font.geist600, fontSize: size, lineHeight: Math.round(size * 1.35), letterSpacing: -0.3, color: c.ink }}>{children}</Text>;
  const Small = ({ children }: { children: string }) => <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{children}</Text>;
  const Mini = ({ label, onPress, grey }: { label: string; onPress: () => void; grey?: boolean }) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ alignSelf: 'flex-start', height: 38, borderRadius: 19, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: grey ? c.surface2 : c.white }}>
      <Text style={{ fontFamily: font.geist600, fontSize: 13.5, lineHeight: 19, color: grey ? c.ink : c.dark }}>{label}</Text>
    </Pressable>
  );

  if (st === 'start') {
    // the first steps, one card each, on a path: the open step is lit and has the button, the later ones wait
    const nextIdx = story.steps.findIndex((y) => !y.done);
    const last = story.steps.length - 1;
    return (
      <View>
        {story.steps.map((x, i) => {
          const go = () => { if (i === 0) router.push(('/assess?m=' + m.id + '&kind=workout') as never); else if (onAssign) onAssign(i === 1 ? 'workout' : 'diet'); else router.push(('/plan/new?kind=' + (i === 1 ? 'workout' : 'diet') + '&m=' + m.id) as never); };
          // once the assessment is done both plans are open at the same time, in either order
          const active = i === nextIdx; // the circle: active is the next step, the rest are incoming
          const now = !x.done && (i === nextIdx || (i > 0 && story.steps[0].done));
          return (
            <View key={x.k} style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ width: 28, alignItems: 'center' }}>
                <View style={{ width: 2, height: 20, backgroundColor: i === 0 ? 'transparent' : c.surface3 }} />
                <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: x.done ? c.btn : 'transparent', borderWidth: x.done ? 0 : 2, borderColor: active ? c.btn : c.chipLine }}>
                  {x.done ? <Check size={16} color={c.white} strokeWidth={3} /> : active ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.btn }} /> : null}
                </View>
                <View style={{ width: 2, flex: 1, backgroundColor: i === last ? 'transparent' : c.surface3 }} />
              </View>
              <View style={{ flex: 1, minHeight: 64, marginBottom: i === last ? 0 : 8, borderRadius: 20, backgroundColor: now || x.done ? c.card : 'transparent', borderWidth: now || x.done ? 0 : 1, borderColor: c.line, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12, overflow: 'hidden' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: now ? font.geist600 : font.geist500, fontSize: 15, lineHeight: 21, color: x.done || now ? c.ink : c.muted }}>{x.k}</Text>
                  {x.done ? <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{i === 0 ? 'Done. Goal: ' + m.goal : 'Given'}</Text> : null}
                  {!x.done && !(i > 0 && story.steps[0].done) ? <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{i === 0 ? 'About 30 min, sets the goal' : i === 1 ? 'Opens after the assessment' : 'Opens after the workout plan'}</Text> : null}
                </View>
                {now ? <Mini label={i === 0 ? 'Start' : 'Add'} onPress={go} /> : null}
                {now || x.done ? <CardEdge radius={20} /> : null}
              </View>
            </View>
          );
        })}
      </View>
    );
  }

  if (st === 'paused' || st === 'expired') {
    return (
      <View style={{ ...card, gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <T>{m.goal}</T>
          <Tag text={st === 'paused' ? 'Paused' : 'Expired'} tone="grey" />
        </View>
        <Small>{st === 'paused' ? 'Membership paused. Nothing is due. ' + first + '’s streak is frozen, not lost, and plans stay as they are.' : 'Membership expired. View only. ' + first + '’s plans and history stay readable.'}</Small>
        <CardEdge radius={24} />
      </View>
    );
  }

  const behind = st === 'behind' || (auto && st !== 'goal' && st !== 'away' && deltaPct <= -3);
  const tag = behind ? { t: 'Behind by ' + Math.abs(deltaPct) + '%', tone: 'warn' as const } : st === 'away' ? { t: 'Away ' + story.awayDays + ' days', tone: 'warn' as const } : st === 'goal' ? { t: m.goalDone >= 1 ? 'Goal reached' : 'Almost there', tone: 'good' as const } : auto && deltaPct >= 3 ? { t: 'Ahead by ' + deltaPct + '%', tone: 'good' as const } : { t: 'On pace', tone: 'good' as const };
  const kg = /Lose|Gain|Build/i.test(m.goal);
  const kgGap = Math.max(0.1, Math.round(Math.abs(m.goalDone - expected) * story.goalKg * 10) / 10);
  // the gap in days: the share of the goal the member is off by, times the days the goal runs
  const gapDays = Math.max(1, Math.round(Math.abs(m.goalDone - expected) * m.weeks * 7));
  const dayTxt = gapDays + (gapDays === 1 ? ' day' : ' days');
  const lead = behind ? (kg ? kgGap + ' kg, ' + dayTxt : dayTxt) : st === 'away' ? 'Away ' + story.awayDays + ' days.' : st === 'goal' ? 'Goal reached.' : deltaPct >= 3 && auto ? (kg ? kgGap + ' kg, ' + dayTxt : dayTxt) : 'On the pace';
  const rest = behind ? ' behind the pace.' : st === 'away' ? ' ' + (s.weeks > 0 ? 'A rest pass keeps the streak.' : 'Send an easy session.') : st === 'goal' ? ' Set the next goal with ' + first + '.' : deltaPct >= 3 && auto ? ' ahead of the pace.' : ' to finish by 30 Nov.';
  const todayI = 1; // Tue 24 Nov in the demo week of 23 to 29 Nov
  return (
    <View style={card}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flexShrink: 1 }}>
          <T size={22}>{m.goal}</T>
          <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>{'by 30 Nov, week ' + m.week + ' of ' + m.weeks}</Text>
        </View>
        <Tag text={tag.t} tone={tag.tone} />
      </View>
      {st === 'away' ? null : (
        <View accessible accessibilityLabel={Math.round(m.goalDone * 100) + '% of the goal done, where ' + first + ' should be today is ' + Math.round(expected * 100) + '%'} style={{ height: 8, borderRadius: 4, backgroundColor: c.track, marginTop: 4 }}>
          <View style={{ width: Math.min(100, Math.round((st === 'goal' ? Math.max(m.goalDone, 0.9) : m.goalDone) * 100)) + '%', height: 8, borderRadius: 4, backgroundColor: behind ? AMBER : c.good }} />
          {st !== 'goal' ? <View style={{ position: 'absolute', left: Math.round(expected * 100) + '%', top: -4, width: 2, height: 16, borderRadius: 1, backgroundColor: c.ink }} /> : null}
        </View>
      )}
      <View style={{ borderRadius: 16, marginTop: 4, paddingHorizontal: 16, paddingVertical: 14, backgroundColor: behind || st === 'away' ? 'rgba(232,163,61,0.12)' : 'rgba(255,255,255,0.07)', gap: st === 'goal' ? 10 : 0 }}>
        <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: '#C3C7D0' }}><Text style={{ fontFamily: font.geist400, color: behind || st === 'away' ? AMBER : c.ink }}>{lead}</Text>{rest}</Text>
        {st === 'goal' ? <Mini label="Set the next goal" onPress={onSetGoal} /> : null}
      </View>
      {st !== 'away' && st !== 'goal' ? <WeekForGoal m={m} todayI={1} weekDone={s.weekDone} planned={story.planned} /> : null}
      <CardEdge radius={24} />
    </View>
  );
}
