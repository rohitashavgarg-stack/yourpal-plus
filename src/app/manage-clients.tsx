import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, ChevronsUpDown, Lock } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { members } from '@/mock/data';
import { TRAINERS } from '@/mock/trainers';
import { useStore } from '@/state/store';
import { PageHeader } from '@/ui/Shell';
import { SoftGlow, CardEdge } from '@/ui/Glass';
import { Avatar, ChipRow } from '@/ui/primitives';
import { Sheet, SheetScroll, SheetTitle } from '@/ui/Overlays';
import { haptic } from '@/ui/haptic';
import { goBack } from '@/ui/nav';

const nameOf = (id: string | null | undefined) => TRAINERS.find((t) => t.id === id)?.name ?? null;
const first = (n: string) => n.split(' ')[0];

// A trainer's round mark: their initials on a blue disc.
function TrainerMark({ id, size }: { id: string | null | undefined; size: number }) {
  const t = TRAINERS.find((x) => x.id === id);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.surface3 ?? c.surface2, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: font.geist600, fontSize: Math.round(size * 0.38), lineHeight: Math.round(size * 0.5), color: c.ink }}>{t?.initials ?? ''}</Text>
    </View>
  );
}

// The head trainer sees every client of the gym and decides which trainer looks after each one.
// Trainers and the split are sample data (src/mock/trainers.ts).
export default function ManageClients() {
  const ins = useSafeAreaInsets();
  const { role, assignments, assignedOn, assign, showToast } = useStore();
  const [filter, setFilter] = useState('all');
  const [pick, setPick] = useState<string | null>(null);
  const none = members.filter((m) => !assignments[m.id]).length;
  const list = members.filter((m) => (filter === 'all' ? true : filter === 'none' ? !assignments[m.id] : assignments[m.id] === filter));
  const pills: { key: string; label: string; n: number; mark?: boolean }[] = [
    { key: 'all', label: 'All', n: members.length },
    ...(none ? [{ key: 'none', label: 'No trainer', n: none }] : []),
    { key: 'me', label: 'You', n: members.filter((m) => assignments[m.id] === 'me').length },
  ];
  const target = members.find((m) => m.id === pick);

  if (role !== 'Head trainer') {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 }}>
        <PageHeader title="Manage clients" onBack={() => goBack('/profile')} />
        <Lock size={28} color={c.muted} />
        <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 25, color: c.ink, textAlign: 'center' }}>Only the head trainer can manage clients</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted, textAlign: 'center' }}>Ask your head trainer to move a client to you or to another trainer.</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: -140, top: -150 }}>
        <SoftGlow color="#7FA6FF" size={460} opacity={0.22} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 8 + 56 + 16, paddingHorizontal: 16, paddingBottom: 60, gap: 16 }}>
        <ChipRow items={pills.map((f) => ({ key: f.key, label: f.label + ' ' + f.n }))} active={filter} onPick={(k) => { haptic.pick(); setFilter(k); }} />

        {list.length === 0 ? (
          <Text style={{ paddingVertical: 24, textAlign: 'center', fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted }}>Every client has a trainer.</Text>
        ) : (
          <View style={{ gap: 12 }}>
            {list.map((m, i) => {
              const tid = assignments[m.id];
              const who = nameOf(tid);
              return (
                <Pressable key={m.id} accessibilityRole="button" accessibilityLabel={m.name + ', ' + (who ? 'with ' + who : 'no trainer yet') + ', change trainer'} onPress={() => { haptic.open(); setPick(m.id); }} style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar name={m.name} size={44} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 22, color: c.ink }}>{m.name}</Text>
                    <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: assignedOn[m.id] ? c.muted : c.amber }}>{assignedOn[m.id] ? 'Assigned ' + assignedOn[m.id] : 'Not assigned yet'}</Text>
                  </View>
                  {who ? (
                    <View style={{ height: 36, paddingLeft: 5, paddingRight: 10, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface }}>
                      <TrainerMark id={tid} size={26} />
                      <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.ink }}>{tid === 'me' ? 'You' : first(who)}</Text>
                      <ChevronsUpDown size={14} color={c.muted} />
                    </View>
                  ) : (
                    <View style={{ height: 36, paddingHorizontal: 16, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: c.amber }}>
                      <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, color: c.dark }}>Assign</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>
      <PageHeader title="Manage clients" sub="Only the head trainer sees this" onBack={() => goBack('/profile')} />

      <Sheet visible={!!target} onClose={() => setPick(null)}>
        <SheetTitle title={target ? 'Assign ' + first(target.name) : ''} sub="Pick the trainer who looks after this client" onClose={() => setPick(null)} />
        <SheetScroll>
          {TRAINERS.map((t) => {
            const on = target ? assignments[target.id] === t.id : false;
            return (
              <Pressable key={t.id} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={t.id === 'me' ? t.name + ', you' : t.name} onPress={() => { if (!target) return; haptic.pick(); assign(target.id, t.id); setPick(null); showToast(first(target.name) + ' is now with ' + (t.id === 'me' ? 'you' : t.name)); }} style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <TrainerMark id={t.id} size={40} />
                <Text style={{ flex: 1, fontFamily: font.geist500, fontSize: 16, lineHeight: 22, color: c.ink }}>{t.id === 'me' ? t.name + ' (you)' : t.name}</Text>
                {on ? <Check size={20} color={c.good} /> : <View style={{ width: 20 }} />}
              </Pressable>
            );
          })}
          {target && assignments[target.id] ? (
            <Pressable accessibilityRole="button" accessibilityLabel={'Unassign ' + target.name + ' from ' + nameOf(assignments[target.id])} onPress={() => { haptic.warn(); const t = nameOf(assignments[target.id]); assign(target.id, null); setPick(null); showToast(first(target.name) + ' has no trainer now. Was with ' + t); }} style={{ marginTop: 8, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: c.amberFill }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 22, color: c.amber }}>{'Unassign from ' + (assignments[target.id] === 'me' ? 'you' : first(nameOf(assignments[target.id]) ?? ''))}</Text>
            </Pressable>
          ) : null}
        </SheetScroll>
      </Sheet>
    </View>
  );
}
