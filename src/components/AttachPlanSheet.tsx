import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Check, Search } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { useRepo, useStore } from '@/state/store';
import type { PlanTileT } from '@/mock/data';
import { Avatar, Button } from '@/ui/primitives';
import { Field } from '@/ui/Field';
import { Sheet, SheetTitle } from '@/ui/Overlays';

// Attach a library plan to members: search, filter, tick, attach. Each member gets their own copy, so changing the library plan later never changes
// what a member already has.
const FILTERS = [
  { k: 'all', label: 'All' },
  { k: 'pt', label: 'PT members' },
  { k: 'floor', label: 'Non-PT members' },
  { k: 'none', label: 'No plan yet' },
];

// half-hour slots from 5:00 am to 10:00 pm
const TIMES = Array.from({ length: 35 }, (_, i) => { const mins = 5 * 60 + i * 30; const h = Math.floor(mins / 60); return (h % 12 || 12) + ':' + String(mins % 60).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); });

export function AttachPlanSheet({ plan, visible, onClose, onAttached, preselect = [] }: { plan: PlanTileT; visible: boolean; onClose: () => void; onAttached: (ids: string[], times?: Record<string, string>) => void; preselect?: string[] }) {
  const { members } = useRepo();
  const { showToast } = useStore();
  const [q, setQ] = useState('');
  const [f, setF] = useState('all');
  const [picked, setPicked] = useState<string[]>(preselect);
  // each member can train at a different time on the same plan
  const [times, setTimes] = useState<Record<string, string>>({});
  const diet = plan.kind === 'diet';
  const list = useMemo(() => {
    let l = members;
    if (f === 'pt') l = l.filter((m) => m.pt);
    if (f === 'floor') l = l.filter((m) => !m.pt);
    if (f === 'none') l = l.filter((m) => !m.plan);
    const n = q.trim().toLowerCase();
    return n ? l.filter((m) => m.name.toLowerCase().includes(n) || m.goal.toLowerCase().includes(n)) : l;
  }, [members, f, q]);
  const toggle = (id: string) => { setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])); setTimes((t) => { if (!(id in t)) return t; const n = { ...t }; delete n[id]; return n; }); };
  const done = () => {
    if (!picked.length) return;
    const set = picked.filter((id) => times[id]);
    onAttached(picked, set.length ? times : undefined);
    showToast(plan.name + ' attached to ' + picked.length + (picked.length === 1 ? ' member' : ' members') + (set.length === 1 && picked.length === 1 ? ', at ' + times[set[0]] : ''));
    setPicked([]);
    setTimes({});
    setQ('');
    setF('all');
    onClose();
  };
  return (
    <Sheet visible={visible} onClose={onClose} full>
      <SheetTitle title="Attach to members" sub={plan.name} onClose={onClose} />
      <View style={{ paddingHorizontal: 16, gap: 12, flex: 1 }}>
        <Text style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 20, color: c.muted }}>Each member gets their own copy. Changing this plan later does not change what they already have.</Text>
        <Field glass value={q} onChangeText={setQ} placeholder="Search members" accessibilityLabel="Search members" leading={<Search size={18} color={c.muted} />} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
          {FILTERS.map((x) => {
            const on = f === x.k;
            return (
              <Pressable key={x.k} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setF(x.k)} style={{ height: 40, borderRadius: 20, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: on ? c.white : c.surface, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 14, color: on ? c.dark : c.ink }}>{x.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ gap: 8, paddingBottom: 8 }}>
          {list.length ? list.map((m) => {
            const on = picked.includes(m.id);
            const has = diet ? false : !!m.plan;
            return (
              <View key={m.id} style={{ borderRadius: 18, backgroundColor: c.surface2, overflow: 'hidden' }}>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={m.name + ', ' + (has ? 'has ' + m.plan : 'no plan yet')}
                  onPress={() => toggle(m.id)}
                  style={{ minHeight: 68, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}
                >
                  <Avatar name={m.name} size={44} />
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15.5, lineHeight: 21, color: c.ink }}>{m.name}</Text>
                    <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: has ? c.amber : c.muted }}>{has ? 'Already has ' + m.plan : m.goal}</Text>
                  </View>
                  <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: on ? 0 : 1.5, borderColor: c.chipLine, backgroundColor: on ? c.btn : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    {on ? <Check size={14} color={c.dark} strokeWidth={3} /> : null}
                  </View>
                </Pressable>

                {on && !diet ? (
                  <View style={{ paddingBottom: 12, gap: 8 }}>
                    <Text style={{ paddingHorizontal: 12, fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{times[m.id] ? 'Trains at ' + times[m.id] : 'Workout time, optional'}</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 12, gap: 8 }}>
                      {TIMES.map((t) => {
                        const sel = times[m.id] === t;
                        return (
                          <Pressable key={t} accessibilityRole="button" accessibilityState={{ selected: sel }} accessibilityLabel={'Workout time for ' + m.name + ', ' + t} onPress={() => setTimes((x) => { const n = { ...x }; if (sel) delete n[m.id]; else n[m.id] = t; return n; })} style={{ height: 40, borderRadius: 20, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: sel ? c.white : c.surface3 }}>
                            <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: sel ? c.dark : c.ink }}>{t}</Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  </View>
                ) : null}
              </View>
            );
          }) : (
            <Text style={{ textAlign: 'center', paddingVertical: 24, fontFamily: font.geist400, fontSize: 14, color: c.muted }}>No members match.</Text>
          )}
        </ScrollView>
        <Button label={picked.length ? 'Attach to ' + picked.length + (picked.length === 1 ? ' member' : ' members') : 'Pick members to attach'} height={56} disabled={!picked.length} onPress={done} />
      </View>
    </Sheet>
  );
}
