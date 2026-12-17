import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AlertTriangle, BellOff, CalendarClock, ClipboardList, MessageSquare, Sparkles, Target, Trophy, UserRoundCheck } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { FILTER_KINDS, Notif, NotifFilter, NotifKind, markAllRead, markRead, useNotifs } from '@/mock/notifications';
import { Avatar, ChipRow } from '@/ui/primitives';
import { Glow, PageHeader } from '@/ui/Shell';
import { goBack } from '@/ui/nav';

// Everything that needs the trainer, in one place. New first, then earlier. Tap one to open it: it is marked as read and takes you to the member, the chat or the plan.

const ICON: Record<NotifKind, { Icon: typeof MessageSquare; warn?: boolean }> = {
  message: { Icon: MessageSquare },
  request: { Icon: ClipboardList },
  due: { Icon: CalendarClock, warn: true },
  task: { Icon: UserRoundCheck },
  risk: { Icon: AlertTriangle, warn: true },
  milestone: { Icon: Trophy },
  draft: { Icon: Sparkles },
};
const FILTERS: { key: NotifFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'messages', label: 'Messages' },
  { key: 'requests', label: 'Requests' },
  { key: 'todo', label: 'To do' },
  { key: 'members', label: 'Members' },
];

function Row({ n, onOpen }: { n: Notif; onOpen: () => void }) {
  const { Icon, warn } = ICON[n.kind];
  const tint = warn ? c.amber : c.accent;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={(n.unread ? 'New. ' : '') + n.title + '. ' + n.sub + (n.time ? '. ' + n.time + ' ago' : '')} onPress={onOpen} style={{ minHeight: 84, borderRadius: 22, backgroundColor: n.unread ? c.card : 'transparent', borderWidth: 1, borderColor: n.unread ? c.line : 'transparent', padding: 14, flexDirection: 'row', gap: 12 }}>
      <View style={{ width: 48, height: 48 }}>
        {n.name ? <Avatar name={n.name} size={48} /> : (
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon size={22} color={tint} /></View>
        )}
        {n.name ? (
          <View style={{ position: 'absolute', right: -4, bottom: -4, width: 22, height: 22, borderRadius: 11, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: c.surface3, alignItems: 'center', justifyContent: 'center' }}><Icon size={11} color={tint} /></View>
          </View>
        ) : null}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={2} style={{ fontFamily: n.unread ? font.geist600 : font.geist500, fontSize: 15, lineHeight: 21, color: n.unread ? c.ink : c.muted }}>{n.title}</Text>
        <Text numberOfLines={2} style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 19, color: c.muted }}>{n.sub}</Text>
        {n.tag ? (
          <View style={{ alignSelf: 'flex-start', marginTop: 4, height: 24, borderRadius: 12, paddingHorizontal: 10, justifyContent: 'center', backgroundColor: n.warn ? c.amberFill : c.fill }}>
            <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 16, color: n.warn ? c.amber : c.muted }}>{n.tag}</Text>
          </View>
        ) : null}
      </View>
      <View style={{ alignItems: 'flex-end', gap: 8 }}>
        {n.time ? <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 17, color: c.muted }}>{n.time}</Text> : null}
        {n.unread ? <View accessibilityLabel="Unread" style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.btn }} /> : null}
      </View>
    </Pressable>
  );
}

export default function Notifications() {
  const ins = useSafeAreaInsets();
  const { items, unread } = useNotifs();
  const [filter, setFilter] = useState<NotifFilter>('all');
  const shown = items.filter((n) => FILTER_KINDS[filter].includes(n.kind));
  const fresh = shown.filter((n) => n.unread);
  const earlier = shown.filter((n) => !n.unread);
  const top = Math.max(ins.top, 0) + 8 + 56 + 28;
  const open = (n: Notif) => { markRead(n.id); router.push(n.route as never); };
  const heading = (t: string, count?: number) => (
    <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, letterSpacing: 0.6, color: c.muted, paddingHorizontal: 6, marginTop: 8 }}>{t.toUpperCase() + (count !== undefined ? '  ' + count : '')}</Text>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Glow k="plans" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top, paddingBottom: Math.max(ins.bottom, 12) + 40, gap: 6 }}>
        <Animated.View entering={FadeIn.duration(180)} style={{ gap: 6 }}>
          <ChipRow items={FILTERS} active={filter} onPick={(k) => setFilter(k as NotifFilter)} style={{ marginHorizontal: 0, marginBottom: 6 }} />
          <View style={{ paddingHorizontal: 16, gap: 6 }}>
            {fresh.length ? <>{heading('New', fresh.length)}{fresh.map((n) => <Row key={n.id} n={n} onOpen={() => open(n)} />)}</> : null}
            {earlier.length ? <>{heading('Earlier')}{earlier.map((n) => <Row key={n.id} n={n} onOpen={() => open(n)} />)}</> : null}
            {!shown.length ? (
              <View accessible accessibilityLabel="Nothing here" style={{ alignItems: 'center', gap: 10, paddingTop: 80, paddingHorizontal: 24 }}>
                <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' }}><BellOff size={30} color={c.muted} /></View>
                <Text style={{ fontFamily: font.geist400, fontSize: 24, lineHeight: 32, letterSpacing: -0.8, color: c.ink }}>You are all caught up</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted, textAlign: 'center' }}>New messages, requests and reminders show up here.</Text>
              </View>
            ) : null}
          </View>
        </Animated.View>
      </ScrollView>
      <PageHeader title="Notifications" sub={unread ? unread + ' new' : 'All read'} onBack={() => goBack('/dashboard')} right={unread ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Mark all as read" hitSlop={6} onPress={() => markAllRead(items.map((n) => n.id))} style={{ height: 44, paddingHorizontal: 6, justifyContent: 'center' }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.accent }}>Read all</Text>
        </Pressable>
      ) : undefined} />
    </View>
  );
}
