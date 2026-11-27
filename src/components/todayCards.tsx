import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { c, font } from '@/theme/tokens';
import { memberById } from '@/state/store';
import { LinearGradient } from 'expo-linear-gradient';
import { CardEdge, SoftGlow } from '@/ui/Glass';
import { Hero3D } from '@/components/SectionBanner';
import { Avatar, Button, Card } from '@/ui/primitives';
import type { PtCard } from '@/mock/data';

// The top of the dashboard: one card for the day. A glow and a solid dumbbell sit behind the big number, then who is next with the two things
// a trainer does about it, then the rest of today's sessions as short rows. It replaces a separate Sessions to mark section.
export function TodayCard({ cards }: { cards: PtCard[] }) {
  const first = cards[0];
  if (!first) return null;
  const m = memberById(first.memberId);
  const rest = cards.slice(1);
  return (
    <View style={{ borderRadius: 28, overflow: 'hidden', backgroundColor: '#14171C' }}>
      <LinearGradient pointerEvents="none" colors={['#1D3556', '#172233', '#14171C']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
      <View pointerEvents="none" style={{ position: 'absolute', right: -70, top: -90 }}>
        <SoftGlow color="#3CCB9A" size={320} opacity={0.32} />
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', left: -90, bottom: -120 }}>
        <SoftGlow color="#4C82F7" size={300} opacity={0.22} />
      </View>
      <View pointerEvents="none" style={{ position: 'absolute', right: 10, top: 0 }}>
        <Hero3D kind="plans" hue="green" size={100} />
      </View>
      <View style={{ padding: 18, gap: 16 }}>
        <View style={{ minHeight: 84, justifyContent: 'center', paddingRight: 110 }}>
          <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: 'rgba(255,255,255,0.62)' }}>Today</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 34, lineHeight: 44, letterSpacing: -1.2, color: c.ink }}>{cards.length + (cards.length === 1 ? ' session' : ' sessions')}</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: 'rgba(255,255,255,0.62)' }}>to mark today</Text>
        </View>
        <View style={{ borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', padding: 14, gap: 12 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={'Open ' + m.name} onPress={() => router.push('/member/' + m.id as never)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={m.name} size={48} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: c.accent }}>Next up</Text>
              <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{m.name}</Text>
              <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{first.week + ', ' + (m.left ?? 0) + ' sessions left'}</Text>
            </View>
          </Pressable>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button label="Mark session" kind="white" height={46} flex onPress={() => router.push(('/sessions/' + m.id + '?mark=done') as never)} />
            <Button label="Message" kind="grey" height={46} onPress={() => router.push('/thread/' + m.id as never)} />
          </View>
        </View>
        {rest.length ? (
          <View style={{ gap: 4 }}>
            {rest.map((p) => {
              const r = memberById(p.memberId);
              return (
                <View key={p.memberId} style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar name={r.name} size={36} />
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.ink }}>{r.name}</Text>
                    <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{p.strip}</Text>
                  </View>
                  <Pressable accessibilityRole="button" accessibilityLabel={'Mark session for ' + r.name} onPress={() => router.push(('/sessions/' + r.id + '?mark=done') as never)} hitSlop={4} style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.12)', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, color: c.ink }}>Mark</Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        ) : null}
      </View>
      <CardEdge radius={28} />
    </View>
  );
}

export type TodoRow = { id: string; title: string; sub: string; memberId: string; route: string; action: string; type: 'plan' | 'goal' | 'assess' };
const TYPE_LABEL: Record<TodoRow['type'], string> = { plan: 'Plans', goal: 'Goals', assess: 'Assessments' };

// Everything waiting on the trainer, filtered by kind. Each row has one plain action button that opens the place where the job is done.
export function TodoList({ rows }: { rows: TodoRow[] }) {
  const [f, setF] = useState<'all' | TodoRow['type']>('all');
  const types = (['plan', 'goal', 'assess'] as const).filter((t) => rows.some((r) => r.type === t));
  const shown = rows.filter((r) => f === 'all' || r.type === f);
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {[{ k: 'all' as const, label: 'All ' + rows.length }, ...types.map((t) => ({ k: t, label: TYPE_LABEL[t] + ' ' + rows.filter((r) => r.type === t).length }))].map((x) => {
          const on = f === x.k;
          return (
            <Pressable key={x.k} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={x.label} onPress={() => setF(x.k)} style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: on ? c.white : c.surface2, justifyContent: 'center' }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{x.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Card pad={0}>
        {shown.map((r, i) => (
          <View key={r.id} style={{ minHeight: 68, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: i < shown.length - 1 ? 1 : 0, borderBottomColor: c.line }}>
            <Avatar name={memberById(r.memberId).name} size={44} />
            <View style={{ flex: 1, gap: 1 }}>
              <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{r.title}</Text>
              <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{r.sub}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={r.action + ', ' + r.title + ', ' + memberById(r.memberId).name} onPress={() => router.push(r.route as never)} hitSlop={4} style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: c.greyFill, justifyContent: 'center' }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, color: c.white }}>{r.action}</Text>
            </Pressable>
          </View>
        ))}
      </Card>
    </View>
  );
}

// Members who have gone quiet, each with a one tap nudge.
export function SlippingList({ rows, onNudge }: { rows: { id: string; memberId: string; line: string }[]; onNudge: (memberId: string) => void }) {
  return (
    <Card pad={0}>
      {rows.map((r, i) => (
        <View key={r.id} style={{ minHeight: 68, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: i < rows.length - 1 ? 1 : 0, borderBottomColor: c.line }}>
          <Pressable accessibilityRole="button" accessibilityLabel={'Open ' + memberById(r.memberId).name} onPress={() => router.push('/member/' + r.memberId as never)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={memberById(r.memberId).name} size={44} />
            <View style={{ flex: 1, gap: 1 }}>
              <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{memberById(r.memberId).name}</Text>
              <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{r.line}</Text>
            </View>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={'Nudge ' + memberById(r.memberId).name} onPress={() => onNudge(r.memberId)} hitSlop={4} style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: c.greyFill, justifyContent: 'center' }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, color: c.white }}>Nudge</Text>
          </Pressable>
        </View>
      ))}
    </Card>
  );
}

// The trainer's week in two numbers: how many members trained and how quickly replies went out.
export function WeekStrip({ trained, total, replied, streak }: { trained: number; total: number; replied: string; streak: number }) {
  const T = ({ label, big, line }: { label: string; big: string; line: string }) => (
    <View style={{ flex: 1, borderRadius: 20, backgroundColor: c.card, padding: 14, gap: 2, overflow: 'hidden' }}>
      <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{label}</Text>
      <Text style={{ fontFamily: font.geist600, fontSize: 24, lineHeight: 32, letterSpacing: -0.5, color: c.ink }}>{big}</Text>
      <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{line}</Text>
      <CardEdge radius={20} />
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <T label="Members who trained" big={trained + ' of ' + total} line="This week" />
      <T label="Replied within a day" big={replied} line={streak + ' day streak'} />
    </View>
  );
}
