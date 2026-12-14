import React, { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Activity as ActivityIcon, ArrowLeft, Check, ClipboardList, LayoutGrid, MessageSquare, Phone, TrendingUp, UserPlus } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById, useStore } from '@/state/store';
import { reassessments, requests, threads, type Request } from '@/mock/data';
import { activityFor } from '@/mock/activity';
import { packSessions } from '@/mock/packSessions';
import { STAGE_OF_PANEL, storyFor } from '@/mock/memberStory';
import { Button } from '@/ui/primitives';
import { BottomAction, GlassBtn } from '@/ui/Shell';
import { ProgressiveBlur } from '@/ui/Glass';
import { goBack } from '@/ui/nav';
import { AddPhotoSheet } from '@/components/AddPhotoSheet';
import { useMemberPhotos } from '@/state/memberPhotos';
import { MemberHeader, usePictureTint } from './MemberHeader';
import { OverviewTab } from './OverviewTab';
import { ActivityTab } from './ActivityTab';
import { ProgressTab } from './ProgressTab';
import { PlansTab } from './PlansTab';
import { RequestSheet } from './RequestSheet';

// The new member page. Four tabs, each answers one question: how are they doing (Overview), what did they do (Activity), how are they changing (Progress), what are they on (Plans).
// The picture, its stickers and the cover colour make it theirs; the four rings under it are the numbers a trainer checks first.
type Tab = 'overview' | 'activity' | 'progress' | 'plans';

function TabBar({ tab, onPick, plansCount, dots }: { tab: Tab; onPick: (t: Tab) => void; plansCount: number; dots: Partial<Record<Tab, boolean>> }) {
  const items: { k: Tab; label: string; Icon: React.ComponentType<{ size?: number; color?: string }> }[] = [
    { k: 'overview', label: 'Overview', Icon: LayoutGrid },
    { k: 'activity', label: 'Activity', Icon: ActivityIcon },
    { k: 'progress', label: 'Progress', Icon: TrendingUp },
    { k: 'plans', label: 'Plans', Icon: ClipboardList },
  ];
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: c.line }}>
      {items.map(({ k, label, Icon }) => {
        const on = tab === k;
        return (
          <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label + (k === 'plans' && plansCount ? ', ' + plansCount + ' waiting' : dots[k] ? ', needs attention' : '')} onPress={() => onPick(k)} style={{ flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 3, borderBottomWidth: 2, borderBottomColor: on ? c.ink : 'transparent', marginBottom: -1 }}>
            <View>
              <Icon size={20} color={on ? c.ink : c.muted} />
              {k === 'plans' && plansCount ? (
                <View style={{ position: 'absolute', top: -6, right: -12, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 4, backgroundColor: c.btn, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 10, lineHeight: 14, color: '#FFFFFF' }}>{plansCount}</Text>
                </View>
              ) : dots[k] ? <View style={{ position: 'absolute', top: -3, right: -8, width: 8, height: 8, borderRadius: 4, backgroundColor: c.amber }} /> : null}
            </View>
            <Text style={{ fontFamily: on ? font.geist600 : font.geist400, fontSize: 12, lineHeight: 17, color: on ? c.ink : c.muted }}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function MemberV2({ id, startTab }: { id: string; startTab?: Tab }) {
  const m = memberById(id);
  const { showToast, done, outcome, memberStage } = useStore();
  const ins = useSafeAreaInsets();
  const top = Math.max(ins.top, 0);
  const scroll = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any
  const tabsY = useRef(420);
  const [tab, setTab] = useState<Tab>(startTab ?? 'overview');
  const [stuck, setStuck] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [handled, setHandled] = useState<string[]>([]);
  const [open, setOpen] = useState<{ req: Request; mode: 'view' | 'decline' } | null>(null);
  const [addPhoto, setAddPhoto] = useState(false);
  const added = useMemberPhotos(m.id);
  const forced = STAGE_OF_PANEL[memberStage] ?? null;
  const story = useMemo(() => storyFor(m, forced), [m, forced]);
  const act = activityFor(m);
  const tint = usePictureTint(m.name, m.id);
  const first = m.name.split(' ')[0];
  const st = story.stage;
  const locked = st === 'paused' || st === 'expired';
  const ps = packSessions(m, !!done[m.id], outcome[m.id]);
  const pack = { markedDone: ps.markedDone, packLeft: ps.packLeft, packTotal: ps.total, pendingCount: ps.pendingCount, next: ps.upcoming[0] };
  const reqs = requests.filter((x) => x.memberId === m.id && !handled.includes(x.id));
  const due = reassessments.find((x) => x.memberId === m.id);
  const firstTime = !!due && /^First/.test(due.kind);
  const thread = threads.find((x) => x.memberId === m.id);
  const s = story.streak;

  const status = st === 'paused' ? { text: 'Membership paused', tone: 'mute' as const } : st === 'expired' ? { text: 'Membership expired', tone: 'mute' as const } : st === 'away' ? { text: 'Away ' + story.awayDays + ' days', tone: 'mute' as const } : { text: act.checkedIn && act.checkInTime && m.status.tone === 'good' ? 'Checked in ' + act.checkInTime : m.status.label, tone: m.status.tone };

  const onScroll = (y: number) => { setScrolled(y > 150); setStuck(y > tabsY.current - (top + 8 + 44 + 4)); };
  const pick = (k: Tab) => { setTab(k); if (stuck) scroll.current?.scrollTo({ y: Math.max(0, tabsY.current - (top + 8 + 44 + 4)), animated: false }); };
  const barH = top + 8 + 44;

  // the one floating action
  const nextNo = (m.total ?? 12) - (m.left ?? 0) + 1;
  const action = locked ? null : st === 'start'
    ? { label: 'Start the first assessment', icon: <ClipboardList size={18} color={c.dark} />, onPress: () => router.push(('/assess?m=' + m.id + '&kind=workout') as never), disabled: false }
    : m.pt
      ? { label: done[m.id] ? 'Session marked done' : 'Mark session ' + nextNo + ' done', icon: <Check size={18} color={c.dark} />, onPress: () => router.push(('/sessions/' + m.id + '?mark=done') as never), disabled: !!done[m.id] }
      : { label: 'Invite to a PT pack', icon: <UserPlus size={18} color={c.dark} />, onPress: () => showToast('Invite sent to ' + m.name), disabled: false };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <ScrollView ref={scroll} scrollEventThrottle={32} onScroll={(e) => onScroll(e.nativeEvent.contentOffset.y)} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 180 }}>
        <MemberHeader m={m} story={story} status={status} tint={tint} top={top} stats={st === 'start' ? [] : [
          { value: s.weekDone + '/' + story.planned, label: 'Workouts' },
          m.pt ? { value: pack.markedDone + '/' + pack.packTotal, label: 'PT sessions' } : { value: String(act.visitsMonth), label: 'Visits' },
          { value: String(s.weeks), label: 'Streak' },
          { value: String(story.prCount), label: 'PRs' },
        ]} />
        <View onLayout={(e) => (tabsY.current = e.nativeEvent.layout.y)} style={{ marginTop: 22, paddingHorizontal: 16, opacity: stuck ? 0 : 1 }}>
          <TabBar tab={tab} onPick={pick} plansCount={locked ? 0 : reqs.length} dots={{ progress: !!due && !locked, activity: st === 'behind' || st === 'away' }} />
        </View>
        <View style={{ paddingHorizontal: 16 }}>
          {tab === 'overview' ? <OverviewTab m={m} story={story} act={act} pack={pack} reqs={reqs} due={due} firstTime={firstTime} onReview={(r) => setOpen({ req: r, mode: 'view' })} /> : null}
          {tab === 'activity' ? <ActivityTab m={m} story={story} act={act} /> : null}
          {tab === 'progress' ? <ProgressTab m={m} story={story} act={act} due={due} firstTime={firstTime} added={added} onAddPhoto={() => setAddPhoto(true)} /> : null}
          {tab === 'plans' ? <PlansTab m={m} story={story} reqs={reqs} onReview={(r, mode) => setOpen({ req: r, mode })} /> : null}
        </View>
      </ScrollView>

      {/* the buttons float over the page; once it scrolls, a blur and the name sit behind them and the tabs pin under them */}
      <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 20 }}>
        {scrolled ? <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: barH + (stuck ? 60 : 28) }}><ProgressiveBlur height={barH + (stuck ? 60 : 28)} solid={barH + (stuck ? 60 : 0)} /></View> : null}
        <View pointerEvents="box-none" style={{ paddingTop: top + 8, height: barH, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <GlassBtn label="Back" onPress={() => goBack('/members')}><ArrowLeft size={20} color={c.ink} /></GlassBtn>
          <Text numberOfLines={1} style={{ flex: 1, textAlign: 'center', fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink, opacity: scrolled ? 1 : 0 }}>{m.name}</Text>
          <View>
            <GlassBtn label={'Message ' + first + (thread?.unread ? ', ' + thread.unread + ' unread' : '')} onPress={() => router.push(('/thread/' + m.id) as never)}><MessageSquare size={20} color={c.ink} /></GlassBtn>
            {thread?.unread ? <View pointerEvents="none" style={{ position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: '#E5484D', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: font.geist600, fontSize: 11, lineHeight: 15, color: '#FFFFFF' }}>{thread.unread}</Text></View> : null}
          </View>
          <GlassBtn label={'Call ' + first} onPress={() => showToast('Calling ' + m.name)}><Phone size={20} color={c.ink} /></GlassBtn>
        </View>
        {stuck ? <View style={{ paddingHorizontal: 16 }}><TabBar tab={tab} onPick={pick} plansCount={locked ? 0 : reqs.length} dots={{ progress: !!due && !locked, activity: st === 'behind' || st === 'away' }} /></View> : null}
      </View>

      {action ? (
        <BottomAction>
          <Button label={action.label} kind="glassPrimary" height={56} icon={action.icon} disabled={action.disabled} onPress={action.onPress} />
        </BottomAction>
      ) : null}

      <RequestSheet
        req={open?.req ?? null}
        mode={open?.mode ?? 'view'}
        m={m}
        onClose={() => setOpen(null)}
        onEdit={(r) => router.push(('/new-plan?edit=1&kind=' + (r.tag === 'Diet plan' ? 'diet' : 'workout') + '&m=' + m.id + '&plan=' + (r.tag === 'Diet plan' ? 'bal18' : 'fat4')) as never)}
        onDeclined={(r) => { setHandled((h) => [...h, r.id]); setOpen(null); showToast('Declined. ' + first + ' will see your message'); }}
      />
      <AddPhotoSheet visible={addPhoto} onClose={() => setAddPhoto(false)} memberId={m.id} name={m.name} />
    </View>
  );
}
