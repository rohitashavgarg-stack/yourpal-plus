import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight, Dumbbell, Pencil, Plus, Sparkles, Utensils, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { c, font } from '@/theme/tokens';
import { members, plans as allPlans, PlanTileT } from '@/mock/data';
import { useStore } from '@/state/store';
import { Avatar, Button, CapDivider, Pill, PinButton, Txt } from '@/ui/primitives';
import { Segmented } from '@/ui/Segmented';
import { Sparkle3D } from '@/ui/Sparkle3D';
import { CardEdge, SoftGlow } from '@/ui/Glass';
import { STRUCTURE } from '@/mock/structure';
import { ScreenShell } from '@/ui/Shell';
import { SearchRow } from '@/components/dashboardCards';
import { AttachPlanSheet } from '@/components/AttachPlanSheet';

const DAYS = ['1', '2', '3', '4', '5', '6', '7'];

// A plan in the list: one slim card. The name, one line about it, and where it stands: given to members, or an Attach button.
// A plan drafted with AI wears a small tag. The week by week detail is on the plan's own page.
function PlanCard({ p, pinned, onPin, attachedTo, onAttach }: { p: PlanTileT; pinned: boolean; onPin: () => void; attachedTo: string[]; onAttach: () => void }) {
  const s = STRUCTURE[p.id];
  const diet = p.kind === 'diet';
  const Icon = diet ? Utensils : Dumbbell;
  const total = s.phases.reduce((a, x) => a + x.weeks, 0);
  const base = p.status.startsWith('Given') ? parseInt(p.status.replace(/\D/g, ''), 10) || 0 : 0;
  const count = base + attachedTo.length;
  const given = count > 0;
  const line = diet ? total + ' weeks, 4 meals a day' : total + ' weeks, ' + p.days + ' days a week';
  const faces = given ? [...attachedTo.map((id) => members.find((mm) => mm.id === id)!).filter(Boolean), ...members.filter((mm) => mm.plan && p.name.toLowerCase().includes(mm.plan.split(',')[0].toLowerCase()))].slice(0, 3) : [];
  return (
    <View style={{ marginBottom: 12 }}>
      <View style={{ borderRadius: 24, backgroundColor: c.card, overflow: 'hidden' }}>
        <Pressable
          onPress={() => router.push('/plan-view/' + p.id)}
          accessibilityRole="button"
          accessibilityLabel={p.name + ', ' + line + (p.ai ? ', drafted with AI' : '')}
          style={{ paddingTop: 14, paddingLeft: 14, paddingRight: 56, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}
        >
          <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
            <Icon size={24} color={diet ? c.good : c.accent} />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            {p.ai ? (
              <View style={{ alignSelf: 'flex-start', height: 20, borderRadius: 10, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,115,185,0.16)' }}>
                <Sparkles size={11} color="#FF8CC8" />
                <Text style={{ fontFamily: font.geist600, fontSize: 11, lineHeight: 14, color: '#FF8CC8' }}>Drafted with AI</Text>
              </View>
            ) : null}
            <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, letterSpacing: -0.3, color: c.ink }}>{p.name}</Text>
            <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{line}</Text>
          </View>
        </Pressable>
        {/* where the plan stands, on its own line under the plan: who has it, or one clear Attach button */}
        <View style={{ marginHorizontal: 14, paddingTop: 10, paddingBottom: 14, borderTopWidth: 1, borderTopColor: c.line, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {given ? (
            <>
              <View style={{ flexDirection: 'row' }}>
                {faces.map((mm, i) => (
                  <View key={mm.id} style={{ marginLeft: i ? -10 : 0, borderRadius: 18, borderWidth: 2, borderColor: c.card }}>
                    <Avatar name={mm.name} size={30} />
                  </View>
                ))}
              </View>
              <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.good }}>{'Given to ' + count}</Text>
            </>
          ) : (
            <>
              <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>Not attached to anyone yet</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={'Attach ' + p.name + ' to members'} onPress={onAttach} style={{ height: 36, borderRadius: 18, paddingHorizontal: 18, backgroundColor: c.white, justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 13.5, color: c.dark }}>Attach</Text>
              </Pressable>
            </>
          )}
        </View>
        <CardEdge radius={24} />
      </View>
      <PinButton pinned={pinned} name={p.name} onPress={onPin} />
    </View>
  );
}

export default function Plans() {
  const { openSheet, planKind: kind, setPlanKind: setKind } = useStore();
  const ins = useSafeAreaInsets();
  const [pins, setPins] = useState<string[]>(allPlans.filter((p) => p.pinned).map((p) => p.id));
  const diet = kind === 'Diet plans';
  const [q, setQ] = useState('');
  const [f, setF] = useState('all');
  const [attached, setAttached] = useState<Record<string, string[]>>({});
  const [attachFor, setAttachFor] = useState<PlanTileT | null>(null);
  const given = (p: PlanTileT) => p.status.startsWith('Given') || (attached[p.id]?.length ?? 0) > 0;
  const main = allPlans
    .filter((p) => p.kind === (diet ? 'diet' : 'workout'))
    .filter((p) => (f === 'on' ? given(p) : f === 'off' ? !given(p) : f === 'ai' ? !!p.ai : true))
    .filter((p) => !q.trim() || p.name.toLowerCase().includes(q.trim().toLowerCase()));
  const card = (p: PlanTileT) => (
    <PlanCard key={p.id} p={p} pinned={pins.includes(p.id)} onPin={() => setPins((s) => (s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id]))} attachedTo={attached[p.id] ?? []} onAttach={() => setAttachFor(p)} />
  );
  const FILTERS = [
    { k: 'all', label: 'All' },
    { k: 'on', label: 'Given to members' },
    { k: 'off', label: 'Not attached' },
    { k: 'ai', label: 'Drafted with AI' },
  ];
  return (
    <>
    <ScreenShell glowKey="plans" title="Plans" sticky={<Segmented items={['Workout plans', 'Diet plans']} value={kind} onChange={setKind} />} pinAfter={14}>
      <View style={{ gap: 12 }}>
        <Segmented items={['Workout plans', 'Diet plans']} value={kind} onChange={setKind} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Pressable
            onPress={() => router.push(('/draft?kind=' + (diet ? 'diet' : 'workout')) as never)}
            accessibilityRole="button"
            accessibilityLabel="Draft a plan with AI"
            style={{ flex: 1, height: 136, borderRadius: 24, backgroundColor: c.card, overflow: 'hidden', padding: 16, justifyContent: 'space-between' }}
          >
            <LinearGradient pointerEvents="none" colors={['rgba(255,150,205,0.62)', 'rgba(255,115,185,0.45)', 'rgba(255,165,218,0.28)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
            <View style={{ height: 44, justifyContent: 'center' }}>
              <Sparkle3D size={52} />
            </View>
            <View>
              <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>Draft with AI</Text>
              <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: 'rgba(255,255,255,0.82)' }}>Pick a goal, edit it</Text>
            </View>
            <CardEdge radius={24} />
          </Pressable>
          <Pressable
            onPress={() => router.push('/plan/new?kind=' + (diet ? 'diet' : 'workout'))}
            accessibilityRole="button"
            accessibilityLabel={diet ? 'Create a diet plan by hand' : 'Create a workout plan by hand'}
            style={{ flex: 1, height: 136, borderRadius: 24, backgroundColor: c.card, overflow: 'hidden', padding: 16, justifyContent: 'space-between' }}
          >
            <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
              <Pencil size={20} color={c.ink} />
            </View>
            <View>
              <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>Create by hand</Text>
              <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>Build it day by day</Text>
            </View>
            <CardEdge radius={24} />
          </Pressable>
        </View>
      </View>
      <View style={{ marginTop: 24, gap: 12 }}>
        <SearchRow placeholder={diet ? 'Search diet plans' : 'Search workout plans'} filter={false} value={q} onChangeText={setQ} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
          {FILTERS.map((x) => {
            const on = f === x.k;
            return (
              <Pressable key={x.k} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setF(x.k)} style={{ height: 40, borderRadius: 20, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: on ? c.white : c.surface, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 14, color: on ? c.dark : c.ink }}>{x.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      <View style={{ marginTop: 16 }}>
        {main.length ? main.map(card) : <Txt variant="sub" style={{ textAlign: 'center', paddingVertical: 30 }}>No plans match.</Txt>}
      </View>
    </ScreenShell>
    {attachFor ? <AttachPlanSheet plan={attachFor} visible onClose={() => setAttachFor(null)} onAttached={(ids) => setAttached((x) => ({ ...x, [attachFor.id]: [...(x[attachFor.id] ?? []), ...ids] }))} /> : null}
    </>
  );
}
