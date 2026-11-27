import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Cake, CalendarDays, ChevronRight, Copy, Dumbbell, EllipsisVertical, Pencil, Pin, Plus, Ruler, Scale, Send, SlidersHorizontal, Sparkles, Target, Trash2, Users, Utensils, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { c, font } from '@/theme/tokens';
import { members, plans as allPlans, PlanTileT } from '@/mock/data';
import { useStore } from '@/state/store';
import { Avatar, Button, CapDivider, Pill, Txt } from '@/ui/primitives';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { Segmented } from '@/ui/Segmented';
import { ContextMenu } from '@/ui/ContextMenu';
import { RangeSlider } from '@/ui/RangeSlider';
import { Sparkle3D } from '@/ui/Sparkle3D';
import { CardEdge, SoftGlow } from '@/ui/Glass';
import { STRUCTURE } from '@/mock/structure';
import { InPageBar, ScreenShell } from '@/ui/Shell';
import { SearchRow } from '@/components/dashboardCards';
import { PlansBackdrop } from '@/components/PlansBackdrop';
import Animated, { FadeIn } from 'react-native-reanimated';
import { AttachPlanSheet } from '@/components/AttachPlanSheet';

const DAYS = ['1', '2', '3', '4', '5', '6', '7'];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// "4 Nov 2026, 4:34 PM"
function stamp(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const h = d.getHours();
  return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() + ', ' + (h % 12 || 12) + ':' + String(d.getMinutes()).padStart(2, '0') + ' ' + (h < 12 ? 'AM' : 'PM');
}

const AGES = ['18-25', '25-30', '30-45', '45-60', '60+'];
// "Men, 25-30 yrs, 160 to 185 cm, 70 to 95 kg"
function whoLine(w: NonNullable<PlanTileT['who']>) {
  return [w.gender === 'Any' ? 'Everyone' : w.gender === 'Male' ? 'Men' : 'Women', w.age === 'Any' ? '' : w.age + ' yrs', w.h[0] + ' to ' + w.h[1] + ' cm', w.w[0] + ' to ' + w.w[1] + ' kg'].filter(Boolean).join(', ');
}
const H_MIN = 130, H_MAX = 210, W_MIN = 30, W_MAX = 130; // the ends of the height and weight sliders
type PlanFilters = { gender: 'Any' | 'Male' | 'Female'; age: string; h: [number, number]; w: [number, number] };
const NO_FILTERS: PlanFilters = { gender: 'Any', age: 'Any', h: [H_MIN, H_MAX], w: [W_MIN, W_MAX] };
// does a plan suit the filters: its gender, age band and ranges have to fit what is asked for
function suits(p: PlanTileT, f: PlanFilters) {
  const w = p.who;
  if (!w) return true;
  if (f.gender !== 'Any' && w.gender !== 'Any' && w.gender !== f.gender) return false;
  if (f.age !== 'Any' && w.age !== 'Any' && w.age !== f.age) return false;
  const overlap = (r: [number, number], q: [number, number]) => r[1] >= q[0] && r[0] <= q[1]; // the plan's range and the asked-for range share some of it
  return overlap(w.h, f.h) && overlap(w.w, f.w);
}

// three small bars that fill up with the level
function LevelBars({ level, color }: { level?: string; color: string }) {
  const n = level === 'Advanced' ? 3 : level === 'Intermediate' ? 2 : 1;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 12 }}>
      {[5, 8, 12].map((h, i) => (
        <View key={i} style={{ width: 3, height: h, borderRadius: 1.5, backgroundColor: color, opacity: i < n ? 1 : 0.3 }} />
      ))}
    </View>
  );
}

// the small food mark: a square with a dot (green, veg and vegan), an amber dot (egg) or a triangle (red, non-veg)
function foodTone(f: string) { return f === 'Non-veg' ? '#E5484D' : f === 'Eggetarian' ? '#E5A93D' : '#1FB67A'; }
function FoodMark({ food }: { food: string }) {
  const col = foodTone(food);
  return (
    <View style={{ width: 14, height: 14, borderRadius: 3, borderWidth: 1.5, borderColor: col, alignItems: 'center', justifyContent: 'center' }}>
      {food === 'Non-veg'
        ? <View style={{ width: 0, height: 0, borderLeftWidth: 3, borderRightWidth: 3, borderBottomWidth: 5, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: col }} />
        : <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: col }} />}
    </View>
  );
}

// One fact about a plan in the info strip: a tiny label with an icon, and the value under it.
function Fact({ icon, label, value, color = c.ink, flex = 1 }: { icon: React.ReactNode; label: string; value: string; color?: string; flex?: number }) {
  return (
    <View style={{ flex, minWidth: 0, gap: 5 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        {icon}
        <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 10.5, lineHeight: 14, letterSpacing: 0.6, color: c.muted }}>{label}</Text>
      </View>
      <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 19, color }}>{value}</Text>
    </View>
  );
}

// A plan in the list. The name with a small icon (blue for a workout, green for a diet, so the two tabs look different)
// and when it was last updated, an info strip with the goal, the length and the level (a diet has no level),
// and where the plan stands: who has it, or an Attach button. A plan drafted with AI wears a small AI tag by its name.
function PlanCard({ p, pinned, onMore, menu, attachedTo, onAttach }: { p: PlanTileT; pinned: boolean; onMore: () => void; menu?: React.ReactNode; attachedTo: string[]; onAttach: () => void }) {
  const s = STRUCTURE[p.id];
  const diet = p.kind === 'diet';
  const Icon = diet ? Utensils : Dumbbell;
  const tint = diet ? c.good : c.accent;
  const total = s.phases.reduce((a, x) => a + x.weeks, 0);
  const base = p.status.startsWith('Given') ? parseInt(p.status.replace(/\D/g, ''), 10) || 0 : 0;
  const count = base + attachedTo.length;
  const given = count > 0;
  const line = total + (total === 1 ? ' week' : ' weeks');
  const updated = stamp(p.updated);
  const matched = [...attachedTo.map((id) => members.find((mm) => mm.id === id)!).filter(Boolean), ...members.filter((mm) => mm.plan && p.name.toLowerCase().includes(mm.plan.split(',')[0].toLowerCase()))];
  // a plan no member's name matches (the diet plans) still shows who has it: some of the members, the same ones every time
  const start = p.id.split('').reduce((a, ch) => a + ch.charCodeAt(0), 0) % Math.max(members.length, 1);
  const spread = [...members.slice(start), ...members.slice(0, start)].slice(0, Math.min(count, 3));
  const faces = given ? (matched.length ? matched : spread).slice(0, 3) : [];
  const divider = <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: c.line }} />;
  return (
    <View style={{ marginBottom: 12, zIndex: menu ? 20 : 0 }}>
      <View style={{ borderRadius: 24, backgroundColor: c.card, overflow: 'hidden' }}>
        <Pressable
          onPress={() => router.push('/plan-view/' + p.id)}
          accessibilityRole="button"
          accessibilityLabel={p.name + (p.goal ? ', goal ' + p.goal : '') + (p.level && !diet ? ', ' + p.level : '') + (diet && p.foodPref?.length ? ', ' + p.foodPref.join(' and ') : '') + ', ' + line + (updated ? ', last updated ' + updated : '') + (p.ai ? ', drafted with AI' : '') + (p.who ? ', for ' + whoLine(p.who) : '')}
          style={{ paddingTop: 16, paddingLeft: 16, paddingRight: 16, paddingBottom: 14, gap: 14 }}
        >
          {/* the name, with a small icon for the kind of plan, and when it was last changed under it */}
          <View style={{ gap: 4, paddingRight: 44 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon size={18} color={tint} />
              <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.geist600, fontSize: 17, lineHeight: 24, letterSpacing: -0.3, color: c.ink }}>{p.name}</Text>
              {pinned ? <Pin size={13} color={c.accent} fill={c.accent} /> : null}
              {p.ai ? (
                <View style={{ height: 20, borderRadius: 10, paddingHorizontal: 7, flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: 'rgba(255,115,185,0.16)' }}>
                  <Sparkles size={10} color="#FF8CC8" />
                  <Text style={{ fontFamily: font.geist600, fontSize: 10.5, lineHeight: 14, color: '#FF8CC8' }}>AI</Text>
                </View>
              ) : null}
            </View>
            {updated ? <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 17, color: c.muted }}>{'Last updated: ' + updated}</Text> : null}
          </View>
          {/* the info strip: goal, length and level side by side */}
          <View style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 16, borderWidth: 1, borderColor: c.line, backgroundColor: 'rgba(255,255,255,0.03)' }}>
            {p.goal ? (
              <View style={{ flex: 1.15, minWidth: 0, padding: 12 }}>
                <Fact icon={<Target size={12} color={tint} />} label="GOAL" value={p.goal} color={tint} />
              </View>
            ) : null}
            {p.goal ? divider : null}
            <View style={{ flex: 0.95, minWidth: 0, padding: 12 }}>
              <Fact icon={<CalendarDays size={12} color={c.muted} />} label="LENGTH" value={line} />
            </View>
            {diet && p.foodPref?.length ? divider : null}
            {diet && p.foodPref?.length ? (
              <View style={{ flex: 1.15, minWidth: 0, padding: 12, gap: 5 }}>
                <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 10.5, lineHeight: 14, letterSpacing: 0.6, color: c.muted }}>FOOD</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <FoodMark food={p.foodPref[0]} />
                  <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.geist600, fontSize: 14, lineHeight: 19, color: foodTone(p.foodPref[0]) }}>{p.foodPref[0] + (p.foodPref.length > 1 ? ' +' + (p.foodPref.length - 1) : '')}</Text>
                </View>
              </View>
            ) : null}
            {!diet && p.level ? divider : null}
            {!diet && p.level ? (
              <View style={{ flex: 1.15, minWidth: 0, padding: 12 }}>
                <Fact icon={<LevelBars level={p.level} color={c.muted} />} label="LEVEL" value={p.level} />
              </View>
            ) : null}
          </View>
          {/* who the plan suits, on one quiet line: gender, age, height and weight, each with a small icon */}
          {p.who ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, rowGap: 6 }}>
              {[
                { Icon: Users, text: p.who.gender === 'Any' ? 'Everyone' : p.who.gender === 'Male' ? 'Men' : 'Women' },
                { Icon: Cake, text: p.who.age === 'Any' ? 'Any age' : p.who.age + ' yrs' },
                { Icon: Ruler, text: p.who.h[0] + '-' + p.who.h[1] + ' cm' },
                { Icon: Scale, text: p.who.w[0] + '-' + p.who.w[1] + ' kg' },
              ].map((x) => (
                <View key={x.text} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <x.Icon size={13} color={c.muted} />
                  <Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, color: c.muted }}>{x.text}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </Pressable>
        {/* where the plan stands, on its own line under the plan: who has it, or one clear Attach button */}
        <View style={{ marginHorizontal: 16, paddingTop: 12, paddingBottom: 14, borderTopWidth: 1, borderTopColor: c.line, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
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
      <Pressable
        onPress={onMore}
        accessibilityRole="button"
        accessibilityLabel={'More actions for ' + p.name}
        style={{ position: 'absolute', top: 8, right: 8, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', zIndex: 5 }}
      >
        <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.surface2, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' }}>
          <EllipsisVertical size={18} color={c.ink} />
        </View>
      </Pressable>
      {menu}
    </View>
  );
}

// A row in the menu a plan's three dots open: an icon and a label
function ActionRow({ Icon, label, tint = c.ink, onPress }: { Icon: React.ComponentType<{ size?: number; color?: string }>; label: string; tint?: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ height: 48, paddingHorizontal: 14, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: pressed ? 'rgba(255,255,255,0.08)' : 'transparent' })}>
      <Icon size={20} color={tint} />
      <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist500, fontSize: 15.5, lineHeight: 22, color: tint }}>{label}</Text>
    </Pressable>
  );
}

// The menu floats right under the three dots, like a context menu: pin, edit, duplicate, then delete set apart in red.
// Near the bottom of the list it opens upward so it is not cut off.
function PlanMenu({ p, pinned, up, onPin, onEdit, onAttach, onDuplicate, onDelete }: { p: PlanTileT; pinned: boolean; up: boolean; onPin: () => void; onEdit: () => void; onAttach: () => void; onDuplicate: () => void; onDelete: () => void }) {
  const Noun = p.kind === 'diet' ? 'Diet Plan' : 'Workout Plan';
  return (
    <ContextMenu
      style={[{ right: 10 }, up ? { bottom: 48 } : { top: 48 }]}
      items={[
        { label: (pinned ? 'Unpin ' : 'Pin ') + Noun, Icon: Pin, onPress: onPin },
        { label: 'Edit ' + Noun, Icon: Pencil, onPress: onEdit },
        { label: 'Attach to members', Icon: Send, onPress: onAttach },
        { label: 'Duplicate ' + Noun, Icon: Copy, onPress: onDuplicate },
        { label: 'Delete ' + Noun, Icon: Trash2, onPress: onDelete, danger: true, dividerBefore: true },
      ]}
    />
  );
}

// Delete asks once more, in a sheet
function ConfirmDelete({ p, onClose, onDelete }: { p: PlanTileT; onClose: () => void; onDelete: () => void }) {
  const noun = p.kind === 'diet' ? 'diet plan' : 'workout plan';
  return (
    <Sheet visible onClose={onClose}>
      <SheetTitle title="Delete this plan?" sub={p.name + ' will be removed for good.'} onClose={onClose} />
      <View style={{ paddingHorizontal: 16, gap: 10, paddingBottom: 8 }}>
        {p.status.startsWith('Given') ? <Txt variant="sub">Members who already have it keep their copy.</Txt> : null}
        <Pressable accessibilityRole="button" accessibilityLabel={'Delete ' + noun} onPress={onDelete} style={{ height: 52, borderRadius: 26, backgroundColor: c.red, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: font.geist600, fontSize: 16, color: c.dark }}>{'Delete ' + noun}</Text>
        </Pressable>
        <Button label="Keep it" kind="dark" height={52} onPress={onClose} />
      </View>
    </Sheet>
  );
}

export default function Plans() {
  const { openSheet, planKind: kind, setPlanKind: setKind, showToast } = useStore();
  const ins = useSafeAreaInsets();
  const [pins, setPins] = useState<string[]>(allPlans.filter((p) => p.pinned).map((p) => p.id));
  // the plans on screen: a copy of the list, so duplicating and deleting show up straight away
  const [list, setList] = useState<PlanTileT[]>(allPlans);
  const [menuFor, setMenuFor] = useState<PlanTileT | null>(null); // whose menu is open under the three dots
  const [deleteFor, setDeleteFor] = useState<PlanTileT | null>(null); // whose delete is being confirmed
  const duplicate = (p: PlanTileT) => {
    const id = p.id + '-copy-' + Date.now();
    const copy: PlanTileT = { ...p, id, name: p.name + ' (copy)', status: 'Not given yet', pinned: false, ai: false, updated: new Date().toISOString() };
    STRUCTURE[id] = STRUCTURE[p.id];
    const at = allPlans.findIndex((x) => x.id === p.id);
    allPlans.splice(at + 1, 0, copy);
    setList([...allPlans]);
    setMenuFor(null);
    showToast('Plan duplicated');
  };
  const remove = (p: PlanTileT) => {
    const at = allPlans.findIndex((x) => x.id === p.id);
    if (at >= 0) allPlans.splice(at, 1);
    setList([...allPlans]);
    setPins((s) => s.filter((x) => x !== p.id));
    setMenuFor(null);
    setDeleteFor(null);
    showToast('Plan deleted');
  };
  const diet = kind === 'Diet plans';
  const [q, setQ] = useState('');
  const [f, setF] = useState('all');
  const [fl, setFl] = useState<PlanFilters>(NO_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const nFilters = [fl.gender !== 'Any', fl.age !== 'Any', fl.h[0] > H_MIN || fl.h[1] < H_MAX, fl.w[0] > W_MIN || fl.w[1] < W_MAX].filter(Boolean).length;
  const [attached, setAttached] = useState<Record<string, string[]>>({});
  const [attachFor, setAttachFor] = useState<PlanTileT | null>(null);
  const given = (p: PlanTileT) => p.status.startsWith('Given') || (attached[p.id]?.length ?? 0) > 0;
  const main = list
    .filter((p) => p.kind === (diet ? 'diet' : 'workout'))
    .filter((p) => (f === 'on' ? given(p) : f === 'off' ? !given(p) : f === 'ai' ? !!p.ai : f === 'pin' ? pins.includes(p.id) : true))
    .filter((p) => suits(p, fl))
    .filter((p) => !q.trim() || p.name.toLowerCase().includes(q.trim().toLowerCase()));
  const card = (p: PlanTileT, i: number) => (
    <PlanCard
      key={p.id}
      p={p}
      pinned={pins.includes(p.id)}
      onMore={() => setMenuFor((m) => (m?.id === p.id ? null : p))}
      menu={
        menuFor?.id === p.id ? (
          <PlanMenu
            p={p}
            pinned={pins.includes(p.id)}
            up={main.length > 2 && i >= main.length - 2}
            onPin={() => { setPins((s) => (s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id])); setMenuFor(null); }}
            onEdit={() => { setMenuFor(null); router.push('/plan/' + p.id); }}
            onAttach={() => { setMenuFor(null); setAttachFor(p); }}
            onDuplicate={() => duplicate(p)}
            onDelete={() => { setMenuFor(null); setDeleteFor(p); }}
          />
        ) : undefined
      }
      attachedTo={attached[p.id] ?? []}
      onAttach={() => setAttachFor(p)}
    />
  );
  const FILTERS = [
    { k: 'all', label: 'All' },
    { k: 'on', label: 'Given to members' },
    { k: 'off', label: 'Not attached' },
    { k: 'pin', label: 'Pinned' },
    { k: 'ai', label: 'Drafted with AI' },
  ];
  return (
    <>
    <ScreenShell glowKey="plans" backdrop={<Animated.View key={'bg' + kind} entering={FadeIn.duration(400)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} pointerEvents="none"><PlansBackdrop kind={diet ? 'diet' : 'workout'} /></Animated.View>} title="Plans" sticky={<Segmented items={['Workout plans', 'Diet plans']} value={kind} onChange={setKind} />} pinAfter={14}>
      <View style={{ gap: 12 }}>
        <InPageBar><Segmented items={['Workout plans', 'Diet plans']} value={kind} onChange={setKind} /></InPageBar>
        <Animated.View key={'cta' + kind} entering={FadeIn.duration(240)} style={{ flexDirection: 'row', gap: 12 }}>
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
            onPress={() => router.push(('/new-plan?kind=' + (diet ? 'diet' : 'workout')) as never)}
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
        </Animated.View>
      </View>
      <View style={{ marginTop: 24, gap: 12 }}>
        <SearchRow placeholder={diet ? 'Search diet plans' : 'Search workout plans'} filter={false} value={q} onChangeText={setQ} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={nFilters ? 'Filters, ' + nFilters + ' on' : 'Filters'} onPress={() => setFiltersOpen(true)} style={{ height: 40, borderRadius: 20, paddingLeft: 12, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: nFilters ? c.white : c.surface, borderWidth: 1, borderColor: nFilters ? c.white : c.line }}>
            <SlidersHorizontal size={16} color={nFilters ? c.dark : c.accent} />
            <Text style={{ fontFamily: font.geist500, fontSize: 14, color: nFilters ? c.dark : c.ink }}>{nFilters ? 'Filters, ' + nFilters : 'Filters'}</Text>
          </Pressable>
          {FILTERS.map((x) => {
            const on = f === x.k;
            return (
              <Pressable key={x.k} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => setF(x.k)} style={{ height: 40, borderRadius: 20, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: on ? c.white : c.surface, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 14, color: on ? c.dark : c.ink }}>{x.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        {nFilters ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            {[
              fl.gender !== 'Any' ? { k: 'g', label: fl.gender === 'Male' ? 'Men' : 'Women', off: () => setFl((x) => ({ ...x, gender: 'Any' })) } : null,
              fl.age !== 'Any' ? { k: 'a', label: fl.age + ' yrs', off: () => setFl((x) => ({ ...x, age: 'Any' })) } : null,
              fl.h[0] > H_MIN || fl.h[1] < H_MAX ? { k: 'h', label: 'Height ' + fl.h[0] + '-' + fl.h[1] + ' cm', off: () => setFl((x) => ({ ...x, h: [H_MIN, H_MAX] })) } : null,
              fl.w[0] > W_MIN || fl.w[1] < W_MAX ? { k: 'w', label: 'Weight ' + fl.w[0] + '-' + fl.w[1] + ' kg', off: () => setFl((x) => ({ ...x, w: [W_MIN, W_MAX] })) } : null,
            ].filter(Boolean).map((x) => (
              <Pressable key={x!.k} accessibilityRole="button" accessibilityLabel={'Remove filter, ' + x!.label} onPress={x!.off} hitSlop={6} style={{ height: 34, borderRadius: 17, paddingLeft: 14, paddingRight: 10, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.surface2, borderWidth: 1, borderColor: c.line }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 18, color: c.ink }}>{x!.label}</Text>
                <X size={14} color={c.muted} />
              </Pressable>
            ))}
            <Pressable accessibilityRole="button" accessibilityLabel="Clear all filters" onPress={() => setFl(NO_FILTERS)} hitSlop={6} style={{ height: 34, paddingHorizontal: 6, justifyContent: 'center' }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.accent }}>Clear all</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
      <Animated.View key={'list' + kind} entering={FadeIn.duration(260)} style={{ marginTop: 16 }}>
        {/* while a menu is open, a tap anywhere else on the list just closes it */}
        {menuFor ? <Pressable accessibilityLabel="Close menu" onPress={() => setMenuFor(null)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 }} /> : null}
        {main.length ? main.map(card) : <Txt variant="sub" style={{ textAlign: 'center', paddingVertical: 30 }}>No plans match.</Txt>}
      </Animated.View>
    </ScreenShell>
    <Sheet visible={filtersOpen} onClose={() => setFiltersOpen(false)}>
      <SheetTitle title="Filter plans" sub="Show plans that suit this person." onClose={() => setFiltersOpen(false)} />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 20, paddingBottom: 8 }}>
        <View style={{ gap: 8 }}>
          <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>Show</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {FILTERS.map((x) => {
              const on = f === x.k;
              return (
                <Pressable key={x.k} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={x.label} onPress={() => setF(x.k)} style={{ height: 40, borderRadius: 20, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: on ? c.white : c.surface2 }}>
                  <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{x.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>Gender</Text>
          <Segmented items={['Any', 'Male', 'Female']} value={fl.gender} onChange={(v) => setFl((x) => ({ ...x, gender: v as PlanFilters['gender'] }))} />
        </View>
        <View style={{ gap: 8 }}>
          <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>Age range</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
            {['Any', ...AGES].map((a) => {
              const on = fl.age === a;
              return (
                <Pressable key={a} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={a === 'Any' ? 'Any age' : a + ' years'} onPress={() => setFl((x) => ({ ...x, age: a }))} style={{ height: 40, borderRadius: 20, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: on ? c.white : c.surface2 }}>
                  <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{a === 'Any' ? 'Any' : a + ' yrs'}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
        <RangeSlider label="Height range" min={H_MIN} max={H_MAX} step={1} unit="cm" value={fl.h} onChange={(v) => setFl((x) => ({ ...x, h: v }))} />
        <RangeSlider label="Weight range" min={W_MIN} max={W_MAX} step={1} unit="kg" value={fl.w} onChange={(v) => setFl((x) => ({ ...x, w: v }))} />
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Button label="Clear" kind="dark" height={56} flex onPress={() => { setFl(NO_FILTERS); setF('all'); }} />
          <Button label={'Show ' + main.length + (main.length === 1 ? ' plan' : ' plans')} kind="white" height={56} flex style={{ flex: 1.5 }} onPress={() => setFiltersOpen(false)} />
        </View>
      </ScrollView>
    </Sheet>
    {deleteFor ? <ConfirmDelete p={deleteFor} onClose={() => setDeleteFor(null)} onDelete={() => remove(deleteFor)} /> : null}
    {attachFor ? <AttachPlanSheet plan={attachFor} visible onClose={() => setAttachFor(null)} onAttached={(ids) => setAttached((x) => ({ ...x, [attachFor.id]: [...(x[attachFor.id] ?? []), ...ids] }))} /> : null}
    </>
  );
}
