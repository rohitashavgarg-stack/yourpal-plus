import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar, Check, Clock, Minus, MessageSquare } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById, useStore } from '@/state/store';
import { PackSession, packSessions } from '@/mock/packSessions';
import { Avatar, Button, Card, Chip } from '@/ui/primitives';
import { Segmented } from '@/ui/Segmented';
import { Sheet, SheetTitle } from '@/ui/Overlays';

const REASONS = ['Member did not come', 'Member cancelled', 'Trainer unavailable', 'Gym was closed'];
const QUICK = ['Good effort', 'Form is improving', 'Add weight next time', 'Rest well today'];
import { NoteField } from '@/ui/Field';
import { BottomAction, PageHeader } from '@/ui/Shell';
import { CardEdge } from '@/ui/Glass';

// All the sessions of one member's PT pack, for the trainer:
//  upcoming (mark done or skipped), completed (accepted by the member, or still waiting for them), and skipped (with the reason).
// Feedback can be given or changed on any session that has been marked.
export default function Sessions() {
  const { m: id, mark: markParam } = useLocalSearchParams<{ m: string; mark?: string }>();
  const m = memberById((id as string) ?? 'aarav');
  const { done, outcome, setOutcome, showToast } = useStore();
  const ins = useSafeAreaInsets();
  const [edit, setEdit] = useState<PackSession | null>(null);
  const [draft, setDraft] = useState('');
  const [fb, setFb] = useState<Record<string, string>>({});
  const first = m.name.split(' ')[0];
  const justMarked = !!done[m.id];
  // marking happens here, in a sheet over the history
  const [marking, setMarking] = useState(false);
  const [kind, setKind] = useState('Done');
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState('');
  useEffect(() => {
    if (markParam && !done[m.id]) {
      setKind(markParam === 'skipped' ? 'Skipped' : 'Done');
      setMarking(true);
    }
  }, [markParam]); // eslint-disable-line react-hooks/exhaustive-deps
  const skipping = kind === 'Skipped';
  const openMark = (k: 'Done' | 'Skipped') => {
    setKind(k);
    setReason('');
    setFeedback('');
    setMarking(true);
  };
  const ps = packSessions(m, justMarked, outcome[m.id]);
  const key = (s: PackSession) => s.status + '-' + s.no;
  const noteOf = (s: PackSession) => fb[key(s)] ?? s.note;
  const acceptedCount = ps.completed.length - ps.pendingCount;
  const doMark = () => {
    if (skipping) {
      setOutcome(m.id, { kind: 'skipped', reason, feedback: feedback.trim() || undefined });
      showToast('Session ' + ps.nextNo + ' marked skipped. It is rebooked and stays in the pack');
    } else {
      setOutcome(m.id, { kind: 'done', feedback: feedback.trim() || undefined });
      showToast('Session ' + ps.nextNo + ' marked done. ' + first + ' accepts it in the app');
    }
    setMarking(false);
  };

  const openFeedback = (s: PackSession) => {
    setDraft(noteOf(s) ?? '');
    setEdit(s);
  };
  const saveFeedback = () => {
    if (!edit) return;
    setFb((x) => ({ ...x, [key(edit)]: draft.trim() }));
    setEdit(null);
    showToast('Feedback saved for Session ' + edit.no + '. ' + first + ' can see it');
  };

  const Stat = ({ v, l, tone }: { v: string; l: string; tone?: string }) => (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <Text style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 27, color: tone ?? c.ink }}>{v}</Text>
      <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 11.5, lineHeight: 16, color: c.muted }}>{l}</Text>
    </View>
  );

  // one finished session: its state, the reason when skipped, and the feedback with a way to change it
  const Row = ({ s, i }: { s: PackSession; i: number }) => {
    const note = noteOf(s);
    const skipped = s.status === 'skipped';
    const waiting = s.status === 'pending';
    return (
      <View style={{ paddingHorizontal: 16, paddingVertical: 14, gap: 10, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: waiting || skipped ? c.warnFill : c.goodFill, alignItems: 'center', justifyContent: 'center' }}>
            {skipped ? <Minus size={16} color={c.amber} /> : waiting ? <Clock size={15} color={c.amber} /> : <Check size={16} color={c.good} />}
          </View>
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15.5, lineHeight: 21, color: c.ink }}>Session {s.no}, {s.focus}</Text>
            <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{s.when}</Text>
          </View>
          <View style={{ height: 26, borderRadius: 13, paddingHorizontal: 10, backgroundColor: waiting || skipped ? c.warnFill : c.goodFill, justifyContent: 'center' }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 12, color: waiting || skipped ? c.amber : c.good }}>{skipped ? 'Skipped' : waiting ? 'Waiting for ' + first : 'Accepted'}</Text>
          </View>
        </View>
        {s.reason ? <Text style={{ marginLeft: 44, fontFamily: font.geist500, fontSize: 13.5, lineHeight: 20, color: c.amber }}>{s.reason}</Text> : null}
        <View style={{ marginLeft: 44, gap: 4 }}>
          {note ? (
            <>
              <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 17, color: c.muted }}>Your feedback</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.ink }}>{note}</Text>
            </>
          ) : null}
          <Pressable accessibilityRole="button" accessibilityLabel={(note ? 'Change' : 'Add') + ' feedback for session ' + s.no} onPress={() => openFeedback(s)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 28 }}>
            <MessageSquare size={14} color={c.accent} />
            <Text style={{ fontFamily: font.geist600, fontSize: 13, color: c.accent }}>{note ? 'Change feedback' : 'Add feedback'}</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 8 + 56 + 8, paddingHorizontal: 16, paddingBottom: 200, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar name={m.name} size={48} />
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 25, color: c.ink }}>{m.name}</Text>
            <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 19, color: c.muted }}>{m.goal + ', ' + (m.plan ?? 'no plan yet')}</Text>
          </View>
        </View>

        <Card pad={16}>
          <View style={{ gap: 14 }}>
            <View>
              <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>PT pack</Text>
              <Text style={{ fontFamily: font.geist600, fontSize: 28, lineHeight: 36, letterSpacing: -0.7, color: c.ink }}>{ps.markedDone} of {ps.total} done</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {Array.from({ length: ps.total }, (_, i) => {
                const pendingFrom = ps.markedDone - ps.pendingCount;
                return <View key={i} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: i < pendingFrom ? c.good : i < ps.markedDone ? c.amber : i === ps.markedDone && !justMarked ? c.accent : c.track }} />;
              })}
            </View>
            <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: c.line, paddingTop: 14 }}>
              <Stat v={String(acceptedCount)} l="Accepted" tone={c.good} />
              <View style={{ width: 1, backgroundColor: c.line }} />
              <Stat v={String(ps.pendingCount)} l="Waiting" tone={ps.pendingCount ? c.amber : undefined} />
              <View style={{ width: 1, backgroundColor: c.line }} />
              <Stat v={String(ps.skippedList.length)} l="Skipped" />
              <View style={{ width: 1, backgroundColor: c.line }} />
              <Stat v={String(ps.packLeft)} l="Left" />
            </View>
          </View>
          <CardEdge radius={24} />
        </Card>

        {ps.pendingCount ? (
          <View style={{ borderRadius: 20, backgroundColor: 'rgba(242,179,91,0.1)', padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, overflow: 'hidden' }}>
            <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: 'rgba(242,179,91,0.18)', alignItems: 'center', justifyContent: 'center' }}>
              <Clock size={18} color={c.amber} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{ps.pendingCount === 1 ? '1 session is waiting for ' + first : ps.pendingCount + ' sessions are waiting for ' + first}</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{first} accepts it in their app. It counts once accepted.</Text>
            </View>
          </View>
        ) : null}

        {justMarked ? (
          <View style={{ borderRadius: 20, backgroundColor: c.card, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, overflow: 'hidden' }}>
            <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: outcome[m.id]?.kind === 'skipped' ? c.warnFill : c.goodFill, alignItems: 'center', justifyContent: 'center' }}>
              {outcome[m.id]?.kind === 'skipped' ? <Minus size={16} color={c.amber} /> : <Check size={16} color={c.good} />}
            </View>
            <Text style={{ flex: 1, fontFamily: font.geist500, fontSize: 14.5, lineHeight: 21, color: c.ink }}>{'Session ' + ps.nextNo + (outcome[m.id]?.kind === 'skipped' ? ' marked skipped' : ' marked done')}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Undo" onPress={() => { setOutcome(m.id, null); showToast('Session ' + ps.nextNo + ' back in your list'); }} hitSlop={8} style={{ height: 36, borderRadius: 18, paddingHorizontal: 14, backgroundColor: c.surface2, justifyContent: 'center' }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 13.5, color: c.accent }}>Undo</Text>
            </Pressable>
            <CardEdge radius={20} />
          </View>
        ) : null}

        <View style={{ gap: 12, marginTop: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: c.ink }}>Upcoming</Text>
            <Text style={{ fontFamily: font.geist500, fontSize: 14, color: c.muted }}>{ps.upcoming.length}</Text>
          </View>
          <Card pad={0}>
            {ps.upcoming.length ? ps.upcoming.map((u, i) => (
              <View key={u.no} style={{ paddingHorizontal: 16, paddingVertical: 12, gap: 12, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: i === 0 ? c.accentFill : c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 20, color: i === 0 ? c.accent : c.ink }}>{u.no}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15.5, lineHeight: 21, color: c.ink }}>Session {u.no}, {u.focus}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Calendar size={13} color={c.muted} />
                      <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{u.when}</Text>
                    </View>
                  </View>
                  {i !== 0 ? (
                    <View style={{ height: 26, borderRadius: 13, paddingHorizontal: 10, backgroundColor: c.muteFill, justifyContent: 'center' }}>
                      <Text style={{ fontFamily: font.geist500, fontSize: 12, color: c.muted }}>{u.note ? 'Rebooked' : 'Booked'}</Text>
                    </View>
                  ) : null}
                </View>
                {i === 0 && !justMarked ? (
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    <Button label="Skipped" kind="dark" height={44} flex icon={<Minus size={16} color={c.ink} />} onPress={() => openMark('Skipped')} />
                    <Button label="Mark done" height={44} flex style={{ flex: 1.3 }} icon={<Check size={16} color="#fff" />} onPress={() => openMark('Done')} />
                  </View>
                ) : null}
              </View>
            )) : (
              <View style={{ padding: 20, gap: 4 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>No more sessions in this pack</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>Talk to {first} about renewing the pack.</Text>
              </View>
            )}
            <CardEdge radius={24} />
          </Card>
        </View>

        <View style={{ gap: 12, marginTop: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: c.ink }}>Completed</Text>
            <Text style={{ fontFamily: font.geist500, fontSize: 14, color: c.muted }}>{ps.history.length}</Text>
          </View>
          <Card pad={0}>
            {ps.history.length ? ps.history.map((s, i) => <Row key={s.no + s.status} s={s} i={i} />) : (
              <View style={{ padding: 20 }}>
                <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>No completed sessions yet.</Text>
              </View>
            )}
            <CardEdge radius={24} />
          </Card>
        </View>

      </ScrollView>

      <PageHeader title="Sessions" sub={m.name} />
      {ps.upcoming.length && !justMarked ? (
        <BottomAction>
          <Button label={'Mark session ' + ps.nextNo + ' done'} height={56} icon={<Check size={18} color="#fff" />} onPress={() => openMark('Done')} />
        </BottomAction>
      ) : null}

      <Sheet visible={marking} onClose={() => setMarking(false)}>
        <SheetTitle title={'Mark session ' + ps.nextNo} sub={m.name + ', ' + (ps.upcoming[0]?.focus ?? '') + ', ' + (ps.upcoming[0]?.when ?? '')} onClose={() => setMarking(false)} />
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingBottom: 8 }}>
          <Segmented items={['Done', 'Skipped']} value={kind} onChange={setKind} />
          {skipping ? (
            <View style={{ gap: 10 }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 13.5, lineHeight: 20, color: c.muted }}>Why was it skipped?</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {REASONS.map((r) => <Chip key={r} label={r} active={reason === r} onPress={() => setReason(r)} />)}
              </View>
              <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>A skipped session is not taken from the pack. It is rebooked for the next slot.</Text>
            </View>
          ) : (
            <Text style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 20, color: c.muted }}>{first} accepts the session in their app. Until then it shows as waiting.</Text>
          )}
          <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>Feedback for {first}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {QUICK.map((q) => <Chip key={q} label={q} onPress={() => setFeedback((f) => (f ? f + ' ' : '') + q + '.')} />)}
          </View>
          <NoteField value={feedback} onChangeText={setFeedback} placeholder={skipping ? 'A word for ' + first + ' about the skipped session. Optional' : 'How did the session go? Optional'} accessibilityLabel="Feedback for this session" maxLength={280} minHeight={88} />
          <Button
            label={skipping ? 'Mark session ' + ps.nextNo + ' skipped' : 'Mark session ' + ps.nextNo + ' done'}
            height={56}
            disabled={skipping && !reason}
            icon={skipping ? <Minus size={18} color="#fff" /> : <Check size={18} color="#fff" />}
            onPress={doMark}
          />
        </ScrollView>
      </Sheet>

      <Sheet visible={!!edit} onClose={() => setEdit(null)}>
        <SheetTitle title={edit ? 'Feedback for Session ' + edit.no : 'Feedback'} onClose={() => setEdit(null)} />
        <View style={{ paddingHorizontal: 16, gap: 12, paddingBottom: 8 }}>
          <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{first} sees this feedback with the session.</Text>
          <NoteField value={draft} onChangeText={setDraft} placeholder={'How did the session go for ' + first + '?'} accessibilityLabel="Session feedback" maxLength={280} minHeight={112} />
          <Button label="Save feedback" height={56} disabled={!draft.trim()} onPress={saveFeedback} />
        </View>
      </Sheet>
    </View>
  );
}
