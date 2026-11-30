import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Check, ChevronRight, ClipboardList, Dumbbell, Flame, SlidersHorizontal, Search, Target, Trophy, Utensils, ArrowRight, Pin } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById, useStore } from '@/state/store';
import { CardEdge, GlassBackdrop, SoftGlow, hasLiquidGlass } from '@/ui/Glass';
import { Avatar, PinButton, Button, Card, Hairline, LinkRow, MemberTile, Pill, ProgressBar, Ring, Sparkline, Txt } from '@/ui/primitives';
import type { PtCard, Request, Thread } from '@/mock/data';
import { Hero3D, HeroKind, Hue } from '@/components/SectionBanner';

export function SearchRow({ placeholder = 'Find a member', filter = true, value, onChangeText, action }: { placeholder?: string; filter?: boolean; value?: string; onChangeText?: (t: string) => void; action?: { label: string; icon: React.ComponentType<{ size?: number; color?: string }>; onPress: () => void } }) {
  // A glass field: a blur and a neutral tint, so a glow behind the page never colours it.
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
      <View style={{ flex: 1, height: 52, borderRadius: 24, borderWidth: 1, borderColor: hasLiquidGlass ? 'transparent' : 'rgba(255,255,255,0.12)', overflow: 'hidden', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 12 }}>
        <GlassBackdrop radius={26} tint="rgba(26,31,40,0.62)" />
        <View style={{ zIndex: 2 }}><Search size={20} color={c.muted} /></View>
        <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#B4BBC8" accessibilityLabel={placeholder} style={{ flex: 1, zIndex: 2, color: c.ink, fontFamily: font.geist400, fontSize: 16, lineHeight: 22, letterSpacing: 0, outlineStyle: 'none' } as never} />
      </View>
      {action ? (
        <Pressable accessibilityRole="button" accessibilityLabel={action.label} onPress={action.onPress} style={({ pressed }) => ({ width: 52, height: 52, borderRadius: 26, backgroundColor: c.white, opacity: pressed ? 0.85 : 1, alignItems: 'center', justifyContent: 'center' })}>
          <action.icon size={22} color={c.dark} />
        </Pressable>
      ) : filter ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Filters" style={{ width: 52, height: 52, borderRadius: 24, borderWidth: 1, borderColor: hasLiquidGlass ? 'transparent' : 'rgba(255,255,255,0.12)', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
          <GlassBackdrop radius={26} tint="rgba(26,31,40,0.62)" />
          <View style={{ zIndex: 2 }}><SlidersHorizontal size={20} color={c.ink} /></View>
        </Pressable>
      ) : null}
    </View>
  );
}

export function CountTiles({ items }: { items: { n: number; label: string; tone?: string; onPress: () => void }[] }) {
  // One card, four columns with thin dividers (the member app's Today card pattern): the number first, the label under it.
  return (
    <Card pad={0}>
      <View style={{ flexDirection: 'row' }}>
        {items.map((i, k) => (
          <Pressable
            key={i.label}
            onPress={i.onPress}
            accessibilityRole="button"
            accessibilityLabel={i.n + ' ' + i.label}
            style={{ flex: 1, minHeight: 76, alignItems: 'center', justifyContent: 'center', gap: 2, borderLeftWidth: k ? 1 : 0, borderLeftColor: c.line }}
          >
            <Text style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 34, letterSpacing: -0.8, color: i.tone ?? c.ink }}>{i.n}</Text>
            <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{i.label}</Text>
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

// Sessions to mark as a stack: one full-width card in front, the next ones peeking out behind it. Swipe the front card away and it goes to the back; no sideways scroll.
export function SessionDeck({ sessions }: { sessions: PtCard[] }) {
  const [i, setI] = useState(0);
  const n = sessions.length;
  const x = useSharedValue(0);
  const next = () => { setI((v) => (v + 1) % Math.max(n, 1)); x.value = 0; };
  const pan = Gesture.Pan()
    .activeOffsetX([-14, 14])
    .onUpdate((e) => { x.value = e.translationX; })
    .onEnd((e) => {
      if (Math.abs(e.translationX) > 90) { x.value = withTiming(e.translationX > 0 ? 420 : -420, { duration: 180 }, (d) => { if (d) runOnJS(next)(); }); } else { x.value = withTiming(0, { duration: 160 }); }
    });
  const front = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { rotate: x.value / 40 + 'deg' }], opacity: 1 - Math.min(Math.abs(x.value) / 600, 0.35) }));
  if (!n) return null;
  const p = sessions[i % n];
  return (
    <View>
      <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted, marginBottom: 8 }}>{(i % n) + 1 + ' of ' + n + (n > 1 ? ', swipe for the next' : '')}</Text>
      <View style={{ marginBottom: n > 2 ? 22 : n > 1 ? 14 : 0 }}>
        {n > 2 ? <View pointerEvents="none" style={{ position: 'absolute', left: 28, right: 28, bottom: -20, height: 70, borderRadius: 24, backgroundColor: c.card, opacity: 0.45 }} /> : null}
        {n > 1 ? <View pointerEvents="none" style={{ position: 'absolute', left: 14, right: 14, bottom: -11, height: 70, borderRadius: 24, backgroundColor: c.card, opacity: 0.75 }} /> : null}
        <GestureDetector gesture={pan}>
          <Animated.View key={p.memberId} style={front}><PtActionCard p={p} full /></Animated.View>
        </GestureDetector>
      </View>
    </View>
  );
}

export function PtActionCard({ p, full }: { p: PtCard; full?: boolean }) {
  const m = memberById(p.memberId);
  const { done } = useStore();
  const isDone = done[m.id];
  const warn = p.stripTone === 'warn';
  return (
    <View style={{ width: full ? '100%' : 320, borderRadius: 24, backgroundColor: c.card, overflow: 'hidden', padding: 16, gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: warn ? c.amber : c.good }} />
          <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: warn ? c.amber : c.good }}>{p.strip}</Text>
        </View>
        <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{p.week}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar name={m.name} size={56} />
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 27, letterSpacing: -0.3, color: c.ink }}>{m.name}</Text>
          <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>Session {(m.total ?? 12) - (m.left ?? 0) + 1} of {m.total ?? 12}</Text>
        </View>
        <Pill label={m.left + ' left'} tone="mute" dot={false} />
      </View>
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.ink }}>{m.goal}</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{p.goalNow} {p.goalOf}</Text>
        </View>
        <ProgressBar value={p.progress} height={6} />
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Button label="Details" kind="dark" onPress={() => router.push('/member/' + m.id)} style={{ width: 96 }} />
        <Button
          label={isDone ? 'Marked done' : 'Mark session done'}
          kind="accent"
          flex
          disabled={isDone}
          onPress={() => router.push(('/sessions/' + m.id + '?mark=done') as never)}
        />
      </View>
      <CardEdge radius={24} />
    </View>
  );
}

export function ThreadRow({ t, last }: { t: Thread; last?: boolean }) {
  // Avatar, then one column: name and time on the first line, the message and its unread badge on the second, an optional flag on the third.
  // The divider starts under the text, not under the avatar.
  return (
    <Pressable
      onPress={() => router.push('/thread/' + t.id)}
      accessibilityRole="button"
      accessibilityLabel={t.name + ', ' + t.last + (t.unread ? ', ' + t.unread + ' unread' : '')}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 14 }}>
        <Avatar name={t.name} size={48} />
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{t.name}</Text>
            <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: t.unread ? c.accent : c.muted }}>{t.time}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: t.unread ? c.ink : c.muted }}>{t.last}</Text>
            {t.unread ? (
              <View style={{ minWidth: 20, height: 20, borderRadius: 10, backgroundColor: c.btn, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 12, lineHeight: 16, color: c.white }}>{t.unread}</Text>
              </View>
            ) : null}
          </View>
          {t.flag ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.amber }} />
              <Text style={{ fontFamily: font.geist500, fontSize: 12.5, lineHeight: 18, color: c.amber }}>{t.flag}</Text>
            </View>
          ) : null}
        </View>
      </View>
      {last ? null : <View style={{ height: 1, backgroundColor: c.line, marginLeft: 60 }} />}
    </Pressable>
  );
}

export function RequestCard({ r, full }: { r: Request; full?: boolean }) {
  const m = memberById(r.memberId);
  const Icon = r.tag === 'Diet plan' ? Utensils : r.tag === 'Goal' ? Target : Dumbbell;
  const { showToast } = useStore();
  return (
    <Card style={{ width: full ? '100%' : 288 }} pad={16}>
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ height: 28, borderRadius: 14, backgroundColor: c.accentFill, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon size={14} color={c.accent} />
            <Txt variant="label" color={c.accent}>{r.tag}</Txt>
          </View>
          <Txt variant="sub" style={{ fontSize: 13 }}>{r.time}</Txt>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar name={m.name} size={36} />
          <Txt variant="h1" style={{ fontSize: 18 }}>{m.name}</Txt>
        </View>
        <Txt variant="sub" numberOfLines={2} style={{ minHeight: 40, fontSize: 13.5 }}>{r.quote}</Txt>
        <View style={{ height: 44, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.06)', paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Txt variant="sub" style={{ textDecorationLine: 'line-through', fontSize: 13 }}>{r.from}</Txt>
          <ArrowRight size={16} color={c.accent} />
          <Txt variant="label" style={{ fontFamily: font.geist600 }}>{r.to}</Txt>
        </View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Button label="Review" height={44} flex onPress={() => router.push(`/member/${m.id}`)} />
          <Button label="Reply" kind="dark" height={44} flex onPress={() => router.push(`/thread/${m.id}`)} />
        </View>
      </View>
    </Card>
  );
}

export function DateCard({ r, full }: { full?: boolean; r: { memberId: string; day: string; month: string; kind: string; last: string; status: string; tone: 'warn' | 'accent' } }) {
  const m = memberById(r.memberId);
  const warn = r.tone === 'warn';
  const col = warn ? c.amber : c.accent;
  const ember = '#FF7A2F';
  return (
    <Pressable
      onPress={() => router.push('/member/' + m.id)}
      accessibilityRole="button"
      accessibilityLabel={m.name + ', ' + r.kind + ', ' + r.status}
      style={{ width: full ? '100%' : 264, borderRadius: 24, backgroundColor: c.card, overflow: 'hidden', padding: 16, gap: 12 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar name={m.name} size={44} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{m.name}</Text>
          <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{r.kind}</Text>
        </View>
        {/* The date tile has a thin ember edge. No glow. */}
        <View style={{ width: 60, height: 64, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 52, height: 58, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: warn ? 'rgba(255,122,47,0.55)' : 'rgba(255,122,47,0.3)', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: font.geist400, fontSize: 26, lineHeight: 30, letterSpacing: -0.8, color: c.ink }}>{r.day}</Text>
            <Txt variant="caps" style={{ fontSize: 10.5, lineHeight: 13, letterSpacing: 1.4, color: ember }}>{r.month}</Txt>
          </View>
        </View>
      </View>
      <View style={{ height: 1, backgroundColor: c.line }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: col }}>{r.status}</Text>
          <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{r.last}</Text>
        </View>
        <View style={{ height: 36, borderRadius: 18, paddingHorizontal: 14, backgroundColor: c.surface2, justifyContent: 'center' }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, color: c.ink }}>Start</Text>
        </View>
      </View>
      <CardEdge radius={24} />
    </Pressable>
  );
}

export function RiskCard({ r }: { r: { memberId: string; reason: string; chips: string[]; bars: number[] } }) {
  const m = memberById(r.memberId);
  const { showToast } = useStore();
  // Every card has the same height: a fixed header, a fixed chart and the button pinned to the bottom. The reason is one line under the name.
  return (
    <View style={{ width: 264, height: 212, borderRadius: 24, backgroundColor: c.card, overflow: 'hidden', padding: 16, justifyContent: 'space-between' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar name={m.name} size={48} />
        <View style={{ flex: 1 }}>
          <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{m.name}</Text>
          <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.amber }}>{r.reason}</Text>
        </View>
      </View>
      <View style={{ gap: 6 }}>
        <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 17, color: c.muted }}>Workouts a week, last 8 weeks</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 34 }}>
          {r.bars.map((b, i) => (
            <View key={i} style={{ flex: 1, height: Math.max(4, (b / 4) * 34), borderRadius: 3, backgroundColor: i >= 5 ? c.amber : 'rgba(255,255,255,0.18)' }} />
          ))}
        </View>
      </View>
      <Button label="Send a nudge" kind="dark" height={44} onPress={() => showToast('Nudge sent to ' + m.name)} />
      <CardEdge radius={24} />
    </View>
  );
}

export function PaceRows({ rows }: { rows: { memberId: string; goal: string; done: number; expect: number; amount: string }[] }) {
  return (
    <Card pad={16}>
      {rows.map((r, i) => {
        const m = memberById(r.memberId);
        return (
          <Pressable
            key={r.memberId}
            onPress={() => router.push(`/member/${m.id}`)}
            accessibilityRole="button"
            accessibilityLabel={`${m.name}, ${r.goal}, behind pace`}
            style={{ paddingVertical: 12, gap: 8, borderBottomWidth: i < rows.length - 1 ? 1 : 0, borderBottomColor: c.hair }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Avatar name={m.name} size={40} />
              <View style={{ flex: 1 }}>
                <Txt variant="h2" style={{ fontSize: 16 }}>{m.name}</Txt>
                <Txt variant="sub" style={{ fontSize: 13 }}>{r.goal}</Txt>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Txt variant="label">{r.amount}</Txt>
                <Txt variant="label" color={c.amber} style={{ fontSize: 12 }}>behind pace</Txt>
              </View>
            </View>
            <ProgressBar value={r.done} height={8} tick={r.expect} />
          </Pressable>
        );
      })}
    </Card>
  );
}

export function Checklist({ rows }: { rows: { id: string; title: string; sub: string; memberId: string; route: string; icon: string }[] }) {
  // Each row is a real job: it opens the plan or the member page where it is done. A row disappears when the job is done there.
  const IconFor = { utensils: Utensils, target: Target, clipboard: ClipboardList } as const;
  return (
    <Card pad={0}>
      {rows.map((r, i) => {
        const Ic = IconFor[r.icon as keyof typeof IconFor] ?? ClipboardList;
        return (
          <Pressable
            key={r.id}
            onPress={() => router.push(r.route as never)}
            accessibilityRole="button"
            accessibilityLabel={r.title + ', ' + r.sub}
            style={{ minHeight: 68, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: i < rows.length - 1 ? 1 : 0, borderBottomColor: c.line }}
          >
            <Avatar name={memberById(r.memberId).name} size={44} />
            <View style={{ flex: 1, gap: 1 }}>
              <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{r.title}</Text>
              <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{r.sub}</Text>
            </View>
            <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
              <Ic size={18} color={c.accent} />
            </View>
          </Pressable>
        );
      })}
    </Card>
  );
}

const MS_ART: Record<string, { kind: HeroKind; hue: Hue }> = {
  trophy: { kind: 'trophy', hue: 'gold' },
  target: { kind: 'target', hue: 'green' },
  flame: { kind: 'flame', hue: 'orange' },
  check: { kind: 'check', hue: 'green' },
};

// One milestone, with its own solid object: a trophy for a PR, a target for a goal, a flame for a streak, a tick for finished workouts.
export function MilestoneCard({ m, full }: { m: { icon: string; big: string; label: string; memberId: string }; full?: boolean }) {
  const art = MS_ART[m.icon] ?? MS_ART.trophy;
  const mem = memberById(m.memberId);
  const { showToast } = useStore();
  return (
    <View style={{ width: full ? '100%' : 158, borderRadius: 24, backgroundColor: c.card, overflow: 'hidden' }}>
      <View style={{ height: 78, alignItems: 'flex-end', paddingRight: 8, paddingTop: 6 }}>
        <Hero3D kind={art.kind} hue={art.hue} size={72} />
      </View>
      <View style={{ paddingHorizontal: 14, paddingBottom: 14, gap: 2 }}>
        <Text style={{ fontFamily: font.outfit600, fontSize: 26, lineHeight: 32, color: c.ink }}>{m.big}</Text>
        <Txt variant="sub" style={{ fontSize: 13 }}>{m.label}</Txt>
        <Txt variant="label">{mem.name}</Txt>
        <Button label="Cheer" kind="white" height={32} onPress={() => showToast(`Cheer sent to ${mem.name}`)} style={{ marginTop: 8 }} />
      </View>
      <CardEdge radius={24} />
    </View>
  );
}

export function WatchCard({ ids }: { ids: string[] }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${ids.length} members you pinned`} style={{ marginTop: 12 }}>
      <Card pad={14}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flexDirection: 'row' }}>
            {ids.map((id, i) => (
              <View key={id} style={{ marginLeft: i ? -10 : 0 }}>
                <Avatar name={memberById(id).name} size={32} />
              </View>
            ))}
          </View>
          <Txt variant="h2" style={{ flex: 1, fontSize: 16 }}>{ids.length} members you pinned</Txt>
          <ChevronRight size={18} color={c.muted} />
        </View>
      </Card>
    </Pressable>
  );
}

export function GroupCard({ g, to = '/members', tint, action }: { g: { title: string; sub: string; rows: { memberId: string; line: string; status: string; tone: 'warn' | 'good' }[] }; to?: string; tint?: string; action?: string }) {
  // The District "offers" card: a coloured title with a chevron, one line under it, then rows of a 64 px tile, the name, a quiet line and a coloured tag line.
  return (
    <View style={{ width: 320, borderRadius: 24, backgroundColor: c.card, overflow: 'hidden', padding: 16 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={g.title} onPress={() => router.navigate(to as never)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: font.geist600, fontSize: 22, lineHeight: 29, letterSpacing: -0.4, color: tint ?? c.accent }}>{g.title}</Text>
        <ChevronRight size={22} color={c.ink} />
      </Pressable>
      <Txt variant="sub" style={{ fontSize: 15, lineHeight: 21, color: c.ink, marginBottom: 8 }}>{g.sub}</Txt>
      <View style={{ gap: 16, marginTop: 8 }}>
        {g.rows.slice(0, 4).map((r, i) => {
          const m = memberById(r.memberId);
          return (
            <View key={r.memberId + i} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 64 }}>
              <Pressable
                onPress={() => router.push('/member/' + m.id)}
                accessibilityRole="button"
                accessibilityLabel={m.name + ', ' + r.status}
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64 }}
              >
                <MemberTile name={m.name} w={64} h={64} radius={12} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{m.name}</Text>
                  <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{r.line}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: r.tone === 'warn' ? c.amber : c.good }} />
                    <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: r.tone === 'warn' ? c.amber : c.good }}>{r.status}</Text>
                  </View>
                </View>
              </Pressable>
              {action ? (
                <Pressable accessibilityRole="button" accessibilityLabel={action + ', ' + m.name} onPress={() => router.push('/member/' + m.id)} hitSlop={4} style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: c.greyFill, justifyContent: 'center' }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, color: c.white }}>{action}</Text>
                </Pressable>
              ) : null}
            </View>
          );
        })}
      </View>
      <CardEdge radius={24} />
    </View>
  );
}

// A pinned member as a rail card (the District "artists" card): a round avatar that overlaps the top edge with a pin button beside it,
// the name and goal, three small stats with icons, a dashed rule and one status line. Initials stand in when there is no photo.
export function MemberRailCard({ id }: { id: string }) {
  const m = memberById(id);
  const [pinned, setPinned] = React.useState(true);
  const stats = [
    { Icon: Dumbbell, v: m.pt && m.left != null ? `${m.left} left` : 'No pack' },
    { Icon: Flame, v: `${m.week} wk` },
    { Icon: Target, v: `${Math.round(m.goalDone * 100)}%` },
  ];
  return (
    <View style={{ width: 232, paddingTop: 44 }}>
    <Pressable
      onPress={() => router.push(`/member/${m.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${m.name}, ${m.goalLine}, ${m.status.label}`}
    >
      <View style={{ borderRadius: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: c.card, overflow: 'hidden', paddingTop: 56, paddingBottom: 16, paddingHorizontal: 16, alignItems: 'center', gap: 4 }}>
        <Txt variant="h1" style={{ fontSize: 18, lineHeight: 26 }}>{m.name}</Txt>
        <Txt variant="sub" numberOfLines={1} style={{ fontSize: 13, lineHeight: 19 }}>{m.goalLine}</Txt>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch', marginTop: 12 }}>
          {stats.map(({ Icon, v }) => (
            <View key={v} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Icon size={14} color={c.muted} />
              <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 18, color: c.muted }}>{v}</Text>
            </View>
          ))}
        </View>
        <View style={{ alignSelf: 'stretch', height: 1, borderTopWidth: 1, borderStyle: 'dashed', borderColor: c.line, marginVertical: 12 }} />
        <Txt variant="label" color={m.status.tone === 'warn' ? c.amber : m.status.tone === 'good' ? c.good : c.ink} style={{ fontSize: 14, lineHeight: 20 }}>{m.status.label}</Txt>
        <Txt variant="sub" style={{ fontSize: 12.5, lineHeight: 18 }}>{m.footer}</Txt>
        <CardEdge radius={24} />
      </View>
      <View style={{ position: 'absolute', top: -44, alignSelf: 'center', borderRadius: 48, borderWidth: 4, borderColor: c.bg }} pointerEvents="none">
        <Avatar name={m.name} size={88} />
      </View>
    </Pressable>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0 }} pointerEvents="box-none">
        <PinButton pinned={pinned} name={m.name} top={44} onPress={() => setPinned((p) => !p)} />
      </View>
    </View>
  );
}

// The last card of a rail: how many more there are, and a way to the whole list.
// The full-width "View all" button under a dashboard section.
export function ViewAllButton({ label, count, onPress }: { label: string; count: number; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={'View all ' + count + ' ' + label} onPress={onPress} style={{ height: 46, borderRadius: 16, marginTop: 12, paddingHorizontal: 20, alignSelf: 'stretch', backgroundColor: c.fill, borderWidth: 1, borderColor: c.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{'View all ' + count}</Text>
      <ChevronRight size={16} color={c.muted} />
    </Pressable>
  );
}

export function SeeAllCard({ label, count, onPress, width = 150 }: { label: string; count: number; onPress: () => void; width?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label + ', see all ' + count} onPress={onPress} style={{ width, alignSelf: 'stretch', minHeight: 140, borderRadius: 24, borderWidth: 1, borderStyle: 'dashed', borderColor: c.chipLine, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 16 }}>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
        <ArrowRight size={20} color={c.ink} />
      </View>
      <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink, textAlign: 'center' }}>{'See all ' + count}</Text>
      <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted, textAlign: 'center' }}>{label}</Text>
    </Pressable>
  );
}
