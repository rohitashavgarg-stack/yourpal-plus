import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { c, font } from '@/theme/tokens';
import { memberById } from '@/state/store';
import { CardEdge } from '@/ui/Glass';
import { Avatar, Button, Card } from '@/ui/primitives';
import type { PtCard } from '@/mock/data';

// The top of the dashboard: who the trainer sees next and how many sessions are left to mark today.
export function TodayCard({ cards }: { cards: PtCard[] }) {
  const first = cards[0];
  if (!first) return null;
  const m = memberById(first.memberId);
  return (
    <View style={{ borderRadius: 24, backgroundColor: c.card, padding: 16, gap: 14, overflow: 'hidden' }}>
      <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{'Today, ' + cards.length + (cards.length === 1 ? ' session' : ' sessions')}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={'Open ' + m.name} onPress={() => router.push('/member/' + m.id as never)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar name={m.name} size={52} />
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 25, color: c.ink }}>{'Next: ' + m.name}</Text>
          <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{first.strip}</Text>
          <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{first.week + ', ' + (m.left ?? 0) + ' sessions left'}</Text>
        </View>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button label="Mark session" kind="white" height={48} flex onPress={() => router.push(('/sessions/' + m.id + '?mark=done') as never)} />
        <Button label="Message" kind="grey" height={48} onPress={() => router.push('/thread/' + m.id as never)} />
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        {cards.map((p, i) => <View key={p.memberId} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i === 0 ? c.accent : c.surface3 }} />)}
      </View>
      <CardEdge radius={24} />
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
