import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ArrowRight, Cake, Info, TextCursorInput, CalendarDays, ChevronRight, Copy, Dumbbell, EllipsisVertical, Link2Off, Pencil, Plus, Ruler, Scale, Send, SlidersHorizontal, Sparkles, Target, Trash2, Users, Utensils, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { c, font } from '@/theme/tokens';
import { plans as allPlans, PlanTileT, programs } from '@/mock/data';
import { PlansBottomBar } from '@/components/PlansBottomBar';
import { useStore } from '@/state/store';
import { Button, CapDivider, Pill, Txt } from '@/ui/primitives';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { ChoiceList, FilterSheet } from '@/components/FilterSheet';
import { ContextMenu, type MenuItem } from '@/ui/ContextMenu';
import { NativeMenu, hasNativeMenu } from '@/ui/NativeMenu';
import { RangeSlider } from '@/ui/RangeSlider';
import { Sparkle3D } from '@/ui/Sparkle3D';
import { CardEdge, GlassBackdrop, SoftGlow } from '@/ui/Glass';
import { STRUCTURE } from '@/mock/structure';
import { InPageBar, ScreenShell } from '@/ui/Shell';
import { SearchRow } from '@/components/dashboardCards';
import Animated, { FadeIn } from 'react-native-reanimated';
import { AttachPlanSheet } from '@/components/AttachPlanSheet';
import { setPlanFab } from '@/components/planFabStore';
import { RenameSheet } from '@/components/RenameSheet';

// The pink behind the top of the Plans page: it starts at the very top and melts into the background, so the AI call to action sits on the page, not in a card.
function PinkGlow({ up }: { up: number }) {
  // `up` is how far the page content starts below the top of the screen: the glow reaches up to the very top and then scrolls away with the page
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: -16, right: -16, top: -up, height: 285 }}>
      {/* above the top edge the glow keeps its first colour, so pulling the page down (the bounce) shows pink, not black */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: -1200, height: 1200, backgroundColor: 'rgba(238,110,165,0.52)' }} />
      <LinearGradient colors={['rgba(238,110,165,0.52)', 'rgba(220,96,152,0.34)', 'rgba(200,82,142,0.18)', 'rgba(180,70,135,0.06)', 'rgba(14,17,22,0)']} locations={[0, 0.3, 0.55, 0.82, 1]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
    </View>
  );
}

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
  return [GENDER_WORD[w.gender], w.age === 'Any' ? '' : w.age + ' yrs', w.h[0] + ' to ' + w.h[1] + ' cm', w.w[0] + ' to ' + w.w[1] + ' kg'].filter(Boolean).join(', ');
}
const H_MIN = 130, H_MAX = 210, W_MIN = 30, W_MAX = 130; // the ends of the height and weight sliders
const GOALS_WORKOUT = ['Weight loss', 'Muscle gain', 'Lean body', 'Strength', 'Flexibility', 'Agility', 'General fitness'];
const GOALS_DIET = ['Weight loss', 'Muscle gain', 'Weight gain', 'Disease management', 'General fitness'];
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
type PlanSort = 'default' | 'new' | 'old' | 'name' | 'given';
const PLAN_SORTS: { k: PlanSort; label: string }[] = [{ k: 'default', label: 'Default order' }, { k: 'new', label: 'Recently updated' }, { k: 'old', label: 'Old to new' }, { k: 'name', label: 'Name, A to Z' }, { k: 'given', label: 'Given to most members' }];
const givenTo = (p: { status: string }) => parseInt(p.status.replace(/\D/g, ''), 10) || 0;
type PlanFilters = { goal: string; level: string; food: string; gender: 'Any' | 'Male' | 'Female' | 'Other'; age: string; h: [number, number]; w: [number, number] };
const NO_FILTERS: PlanFilters = { goal: 'Any', level: 'Any', food: 'Any', gender: 'Any', age: 'Any', h: [H_MIN, H_MAX], w: [W_MIN, W_MAX] };
// does a plan suit the filters: its gender, age band and ranges have to fit what is asked for
function suits(p: PlanTileT, f: PlanFilters) {
  if (f.goal !== 'Any' && p.goal !== f.goal) return false;
  if (f.level !== 'Any' && p.level !== f.level) return false;
  if (f.food !== 'Any' && !(p.foodPref ?? []).includes(f.food)) return false;
  const w = p.who;
  if (!w) return true;
  if (f.gender !== 'Any' && w.gender !== f.gender) return false;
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
// Who a plan is for, in words: a plan is for men, women or other, never everyone.
const GENDER_WORD = { Male: 'Men', Female: 'Women', Other: 'Other' } as const;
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
function PlanCard({ p, onMore, menu, items, attachedTo, onAttach }: { p: PlanTileT; onMore: () => void; menu?: React.ReactNode; items?: MenuItem[]; attachedTo: string[]; onAttach: () => void }) {
  const s = STRUCTURE[p.id];
  const diet = p.kind === 'diet';
  const Icon = diet ? Utensils : Dumbbell;
  const tint = diet ? c.good : c.accent;
  const total = s.phases.reduce((a, x) => a + x.weeks, 0);
  const line = total + (total === 1 ? ' week' : ' weeks');
  const updated = stamp(p.updated);
  const divider = <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: c.line }} />;
  return (
    <View style={{ marginBottom: 12, zIndex: menu ? 20 : 0 }}>
      <View style={{ borderRadius: 24, backgroundColor: c.card, overflow: 'hidden' }}>
        <Pressable
          onPress={() => router.push('/plan/' + p.id)}
          accessibilityRole="button"
          accessibilityLabel={p.name + (p.goal ? ', goal ' + p.goal : '') + (p.level && !diet ? ', ' + p.level : '') + (diet && p.foodPref?.length ? ', ' + p.foodPref.join(' and ') : '') + ', ' + line + (updated ? ', last updated ' + updated : '') + (p.ai ? ', drafted with AI' : '') + (p.who ? ', for ' + whoLine(p.who) : '')}
          style={{ paddingTop: 16, paddingLeft: 16, paddingRight: 16, paddingBottom: 14, gap: 14 }}
        >
          {/* the name, with a small icon for the kind of plan, and when it was last changed under it */}
          <View style={{ gap: 4, paddingRight: 44 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon size={18} color={tint} />
              <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.geist600, fontSize: 17, lineHeight: 24, letterSpacing: -0.3, color: c.ink }}>{p.name}</Text>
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
              <View style={{ flex: 1.1, minWidth: 0, paddingVertical: 12, paddingHorizontal: 10 }}>
                <Fact icon={<Target size={12} color={tint} />} label="GOAL" value={p.goal} color={tint} />
              </View>
            ) : null}
            {p.goal ? divider : null}
            <View style={{ flex: 1.15, minWidth: 0, paddingVertical: 12, paddingHorizontal: 10 }}>
              <Fact icon={<CalendarDays size={12} color={c.muted} />} label="DURATION" value={line} />
            </View>
            {diet && p.foodPref?.length ? divider : null}
            {diet && p.foodPref?.length ? (
              <View style={{ flex: 1, minWidth: 0, paddingVertical: 12, paddingHorizontal: 10, gap: 5 }}>
                <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 10.5, lineHeight: 14, letterSpacing: 0.6, color: c.muted }}>FOOD</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <FoodMark food={p.foodPref[0]} />
                  <Text numberOfLines={1} style={{ flexShrink: 1, fontFamily: font.geist600, fontSize: 14, lineHeight: 19, color: foodTone(p.foodPref[0]) }}>{p.foodPref[0] + (p.foodPref.length > 1 ? ' +' + (p.foodPref.length - 1) : '')}</Text>
                </View>
              </View>
            ) : null}
            {!diet && p.level ? divider : null}
            {!diet && p.level ? (
              <View style={{ flex: 1, minWidth: 0, paddingVertical: 12, paddingHorizontal: 10 }}>
                <Fact icon={<LevelBars level={p.level} color={c.muted} />} label="LEVEL" value={p.level} />
              </View>
            ) : null}
          </View>
          {/* who the plan suits, on one quiet line: gender, age, height and weight, each with a small icon */}
          {p.who ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10, rowGap: 6 }}>
              {[
                { Icon: Users, text: GENDER_WORD[p.who.gender] },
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
        <CardEdge radius={24} />
      </View>
      {hasNativeMenu && items ? (
        <View style={{ position: 'absolute', top: 8, right: 8, zIndex: 5 }}>
          <NativeMenu items={items}>
            <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.surface2, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' }}>
              <EllipsisVertical size={18} color={c.ink} />
            </View>
          </NativeMenu>
        </View>
      ) : (
      <Pressable
        onPress={onMore}
        accessibilityRole="button"
        accessibilityLabel={'More actions for ' + p.name}
        style={{ position: 'absolute', top: 8, right: 8, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', zIndex: 5 }}
      >
        <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.surface2, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center', opacity: menu ? 0 : 1 }}>
          <EllipsisVertical size={18} color={c.ink} />
        </View>
      </Pressable>
      )}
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

// The menu floats right under the three dots, like a context menu: edit, attach, duplicate, then delete set apart in red.
// Near the bottom of the list it opens upward so it is not cut off.
function planItems(p: PlanTileT, h: { onEdit: () => void; onView: () => void; onRename: () => void; onAttach: () => void; onDuplicate: () => void; onDelete: () => void }): MenuItem[] {
  return [
    { label: 'Edit plan', Icon: Pencil, onPress: h.onEdit },
    { label: 'View details', Icon: Info, onPress: h.onView },
    { label: 'Rename plan', Icon: TextCursorInput, onPress: h.onRename },
    { label: 'Attach to members', Icon: Send, onPress: h.onAttach },
    { label: 'Duplicate plan', Icon: Copy, onPress: h.onDuplicate },
    { label: 'Delete plan', Icon: Trash2, onPress: h.onDelete, danger: true, dividerBefore: true },
  ];
}
function PlanMenu({ p, onClose, onEdit, onView, onRename, onAttach, onDuplicate, onDelete }: { p: PlanTileT; onClose: () => void; onEdit: () => void; onView: () => void; onRename: () => void; onAttach: () => void; onDuplicate: () => void; onDelete: () => void }) {
  return (
    <ContextMenu
      morph={{ top: 12, right: 12, size: 36, radius: 12 }}
      onClose={onClose}
      items={[
        { label: 'Edit plan', Icon: Pencil, onPress: onEdit },
        { label: 'View details', Icon: Info, onPress: onView },
        { label: 'Rename plan', Icon: TextCursorInput, onPress: onRename },
        { label: 'Attach to members', Icon: Send, onPress: onAttach },
        { label: 'Duplicate plan', Icon: Copy, onPress: onDuplicate },
        { label: 'Delete plan', Icon: Trash2, onPress: onDelete, danger: true, dividerBefore: true },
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
  return <PlansScreen />;
}

// `page` is the new version: Plans opens as its own page, with a back button on top and only Workout and Diet at the bottom.
export function PlansScreen({ page }: { page?: boolean }) {
  const { openSheet, planKind: kind, setPlanKind: setKind, showToast, programId } = useStore();
  const ins = useSafeAreaInsets();
  // the plans on screen: a copy of the list, so duplicating and deleting show up straight away
  const [list, setList] = useState<PlanTileT[]>(allPlans);
  useFocusEffect(React.useCallback(() => { setList([...allPlans]); }, [])); // details saved on their own page show here when we come back
  const [menuFor, setMenuFor] = useState<PlanTileT | null>(null); // whose menu is open under the three dots
  const [renameFor, setRenameFor] = useState<PlanTileT | null>(null); // whose name is being changed
  const [deleteFor, setDeleteFor] = useState<PlanTileT | null>(null); // whose delete is being confirmed
  const duplicate = (p: PlanTileT) => {
    const id = p.id + '-copy-' + Date.now();
    const copy: PlanTileT = { ...p, id, name: p.name + ' (copy)', status: 'Not given yet', ai: false, updated: new Date().toISOString() };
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
    setMenuFor(null);
    setDeleteFor(null);
    showToast('Plan deleted');
  };
  const diet = kind === 'Diet plans';
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false); // while searching, the AI banner steps aside so the search bar moves to the top
  const [f, setF] = useState('all');
  const [fl, setFl] = useState<PlanFilters>(NO_FILTERS);
  const [sort, setSort] = useState<PlanSort>('default');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const aiTitle = diet ? 'Create diet plan with AI' : 'Create workout with AI';
  const goAi = () => router.push(('/draft?kind=' + (diet ? 'diet' : 'workout')) as never);
  // the + above the nav bar is drawn by the tab layout; this screen only says what it does
  React.useEffect(() => { setPlanFab({ kind: diet ? 'diet' : 'workout', aiLabel: 'Create with AI', handLabel: 'Create by yourself', onAi: goAi, onHand: goHand }); return () => setPlanFab(null); }); // eslint-disable-line react-hooks/exhaustive-deps
  const goHand = () => router.push(('/new-plan?kind=' + (diet ? 'diet' : 'workout')) as never);
  const nFilters = [fl.goal !== 'Any', fl.level !== 'Any', fl.food !== 'Any', fl.gender !== 'Any', fl.age !== 'Any', fl.h[0] > H_MIN || fl.h[1] < H_MAX, fl.w[0] > W_MIN || fl.w[1] < W_MAX].filter(Boolean).length;
  const [attached, setAttached] = useState<Record<string, string[]>>({});
  const [attachFor, setAttachFor] = useState<PlanTileT | null>(null);
  const given = (p: PlanTileT) => p.status.startsWith('Given') || (attached[p.id]?.length ?? 0) > 0;
  const main = list
    .filter((p) => p.kind === (diet ? 'diet' : 'workout'))
    .filter((p) => (f === 'on' ? given(p) : f === 'off' ? !given(p) : f === 'ai' ? !!p.ai : true))
    .filter((p) => suits(p, fl))
    .filter((p) => !q.trim() || p.name.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => (sort === 'new' ? (b.updated ?? '').localeCompare(a.updated ?? '') : sort === 'old' ? (a.updated ?? '').localeCompare(b.updated ?? '') : sort === 'name' ? a.name.localeCompare(b.name) : sort === 'given' ? givenTo(b) - givenTo(a) : 0));
  const card = (p: PlanTileT, i: number) => (
    <PlanCard
      key={p.id}
      p={p}
      onMore={() => setMenuFor((m) => (m?.id === p.id ? null : p))}
      items={planItems(p, { onEdit: () => router.push('/plan/' + p.id + '?edit=1'), onView: () => router.push(('/plan-details?id=' + p.id) as never), onRename: () => setRenameFor(p), onAttach: () => setAttachFor(p), onDuplicate: () => duplicate(p), onDelete: () => setDeleteFor(p) })}
      menu={
        menuFor?.id === p.id ? (
          <PlanMenu
            p={p}
            onClose={() => setMenuFor(null)}
            onEdit={() => { setMenuFor(null); router.push('/plan/' + p.id + '?edit=1'); }}
            onView={() => { setMenuFor(null); router.push(('/plan-details?id=' + p.id) as never); }}
            onRename={() => { setMenuFor(null); setRenameFor(p); }}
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
    { k: 'ai', label: 'Drafted with AI' },
  ];
  // the filter chips: they stay in the page until they reach the header, then a copy pins under it (workout and diet plans)
  const chips = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Filters" onPress={() => setFiltersOpen(true)} style={{ height: 40, borderRadius: 20, paddingLeft: 12, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 8, overflow: 'hidden' }}>
            <GlassBackdrop radius={20} tint="rgba(255,255,255,0.1)" />
        <View style={{ zIndex: 2 }}><SlidersHorizontal size={16} color={c.ink} /></View>
        <Text style={{ zIndex: 2, fontFamily: font.geist500, fontSize: 14, color: c.ink }}>Filters</Text>
      </Pressable>
      {[
        sort !== 'default' ? { k: 'sort', label: PLAN_SORTS.find((x) => x.k === sort)?.label ?? '', off: () => setSort('default') } : null,
        f !== 'all' ? { k: 'show', label: FILTERS.find((x) => x.k === f)?.label ?? '', off: () => setF('all') } : null,
        fl.goal !== 'Any' ? { k: 'goal', label: fl.goal, off: () => setFl((x) => ({ ...x, goal: 'Any' })) } : null,
        fl.food !== 'Any' ? { k: 'food', label: fl.food, off: () => setFl((x) => ({ ...x, food: 'Any' })) } : null,
        fl.level !== 'Any' ? { k: 'level', label: fl.level, off: () => setFl((x) => ({ ...x, level: 'Any' })) } : null,
        fl.gender !== 'Any' ? { k: 'g', label: fl.gender === 'Male' ? 'Men' : fl.gender === 'Female' ? 'Women' : 'Other', off: () => setFl((x) => ({ ...x, gender: 'Any' })) } : null,
        fl.age !== 'Any' ? { k: 'a', label: fl.age + ' yrs', off: () => setFl((x) => ({ ...x, age: 'Any' })) } : null,
        fl.h[0] > H_MIN || fl.h[1] < H_MAX ? { k: 'h', label: 'Height ' + fl.h[0] + '-' + fl.h[1] + ' cm', off: () => setFl((x) => ({ ...x, h: [H_MIN, H_MAX] })) } : null,
        fl.w[0] > W_MIN || fl.w[1] < W_MAX ? { k: 'w', label: 'Weight ' + fl.w[0] + '-' + fl.w[1] + ' kg', off: () => setFl((x) => ({ ...x, w: [W_MIN, W_MAX] })) } : null,
      ].filter(Boolean).map((x) => (
        <Pressable key={x!.k} accessibilityRole="button" accessibilityState={{ selected: true }} accessibilityLabel={'Remove filter, ' + x!.label} onPress={x!.off} style={{ height: 40, borderRadius: 20, paddingLeft: 16, paddingRight: 12, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.white, borderWidth: 1, borderColor: c.white }}>
          <Text style={{ fontFamily: font.geist500, fontSize: 14, color: c.dark }}>{x!.label}</Text>
          <X size={16} color={c.dark} strokeWidth={2.5} />
        </Pressable>
      ))}
      {[
        // the first chips fit the kind of plan: a workout is narrowed by level, a diet by what the member eats
        ...(diet
          ? ['Veg', 'Non-veg', 'Eggetarian', 'Vegan'].map((v) => ({ k: 'food-' + v, label: v, on: fl.food === v, icon: <FoodMark food={v} />, press: () => setFl((x) => ({ ...x, food: v })) }))
          : LEVELS.map((v) => ({ k: 'level-' + v, label: v, on: fl.level === v, icon: <LevelBars level={v} color={c.ink} />, press: () => setFl((x) => ({ ...x, level: v })) }))),
        { k: 'on', label: 'Given to members', on: f === 'on', icon: <Users size={16} color={c.ink} />, press: () => setF('on') },
        { k: 'off', label: 'Not attached', on: f === 'off', icon: <Link2Off size={16} color={c.ink} />, press: () => setF('off') },
        { k: 'ai', label: 'Drafted with AI', on: f === 'ai', icon: <Sparkles size={16} color={c.ink} />, press: () => setF('ai') },
      ].filter((x) => !x.on).map((x) => (
        <Pressable key={x.k} accessibilityRole="button" accessibilityLabel={x.label} onPress={x.press} style={{ height: 40, borderRadius: 20, paddingLeft: 14, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 8, overflow: 'hidden' }}>
          <GlassBackdrop radius={20} tint="rgba(255,255,255,0.1)" />
          <View style={{ zIndex: 2 }}>{x.icon}</View>
          <Text style={{ zIndex: 2, fontFamily: font.geist500, fontSize: 14, color: c.ink }}>{x.label}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
  return (
    <>
    <ScreenShell title="Plans" sticky={chips} pinAfter={200} backHeader={page ? { title: 'Plans', sub: programs.find((x) => x.id === programId)?.gym } : undefined}>
      <View style={{ gap: 12 }}>
        <PinkGlow up={insets.top + 8 + 56 + 12} />
        {searching ? null : <Pressable accessibilityRole="button" accessibilityLabel={aiTitle} onPress={goAi} style={({ pressed }) => ({ paddingVertical: 8, opacity: pressed ? 0.9 : 1 })}>
          <View pointerEvents="none" style={{ position: 'absolute', right: -6, top: -14 }}><Sparkle3D size={128} kind={diet ? 'diet' : 'workout'} /></View>
          <View style={{ gap: 14 }}>
            <View style={{ gap: 4, paddingRight: 100 }}>
              <Text style={{ fontFamily: font.geist400, fontSize: 22, lineHeight: 30, letterSpacing: -0.7, color: c.white }}>{aiTitle}</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 14.5, lineHeight: 21, color: 'rgba(255,255,255,0.8)' }}>{diet ? 'Pick a food type, get a meal plan' : 'Pick a goal, get a full plan'}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', height: 36, paddingHorizontal: 16, borderRadius: 18, backgroundColor: c.white }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.dark }}>Get started</Text>
              <ArrowRight size={15} color={c.dark} />
            </View>
          </View>
        </Pressable>}
        <SearchRow placeholder={diet ? 'Search diet plans' : 'Search workout plans'} filter={false} value={q} onChangeText={setQ} onSearching={setSearching} />
        {/* the filters that are on show first, each with a cross to switch it off; then the quick filters that are still off */}
        <InPageBar>{chips}</InPageBar>
      </View>
      <Animated.View key={'list' + kind} entering={FadeIn.duration(260)} style={{ marginTop: 16 }}>
        {/* while a menu is open, a tap anywhere else on the list just closes it */}
        {menuFor ? <Pressable accessibilityLabel="Close menu" onPress={() => setMenuFor(null)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 }} /> : null}
        {main.length ? main.map(card) : <Txt variant="sub" style={{ textAlign: 'center', paddingVertical: 30 }}>No plans match.</Txt>}
      </Animated.View>
    </ScreenShell>
    {page ? <PlansBottomBar /> : null}
    <FilterSheet visible={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filter plans" sub="Show plans that suit this person." onClear={() => { setFl(NO_FILTERS); setF('all'); setSort('default'); }} applyLabel={'Show ' + main.length + (main.length === 1 ? ' plan' : ' plans')}
      groups={[
        { key: 'show', title: 'Show', active: f !== 'all' ? 1 : 0, node: <ChoiceList value={f} onPick={setF} options={FILTERS.map((x) => ({ k: x.k, label: x.label }))} /> },
        { key: 'goal', title: 'Goal', active: fl.goal !== 'Any' ? 1 : 0, node: <ChoiceList value={fl.goal} onPick={(v) => setFl((x) => ({ ...x, goal: v }))} options={['Any', ...(diet ? GOALS_DIET : GOALS_WORKOUT)].map((g) => ({ k: g, label: g }))} /> },
        ...(diet ? [{ key: 'food', title: 'Food type', active: fl.food !== 'Any' ? 1 : 0, node: <ChoiceList value={fl.food} onPick={(v) => setFl((x) => ({ ...x, food: v }))} options={['Any', 'Veg', 'Eggetarian', 'Non-veg', 'Vegan'].map((g) => ({ k: g, label: g }))} /> }] : [{ key: 'level', title: 'Level', active: fl.level !== 'Any' ? 1 : 0, node: <ChoiceList value={fl.level} onPick={(v) => setFl((x) => ({ ...x, level: v }))} options={['Any', ...LEVELS].map((g) => ({ k: g, label: g }))} /> }]),
        { key: 'gender', title: 'Gender', active: fl.gender !== 'Any' ? 1 : 0, node: <ChoiceList value={fl.gender} onPick={(v) => setFl((x) => ({ ...x, gender: v }))} options={(['Any', 'Male', 'Female', 'Other'] as const).map((g) => ({ k: g, label: g }))} /> },
        { key: 'age', title: 'Age range', active: fl.age !== 'Any' ? 1 : 0, node: <ChoiceList value={fl.age} onPick={(v) => setFl((x) => ({ ...x, age: v }))} options={['Any', ...AGES].map((a) => ({ k: a, label: a === 'Any' ? 'Any age' : a + ' yrs' }))} /> },
        { key: 'height', title: 'Height range', active: fl.h[0] > H_MIN || fl.h[1] < H_MAX ? 1 : 0, node: <RangeSlider label="Height range" min={H_MIN} max={H_MAX} step={1} unit="cm" value={fl.h} onChange={(v) => setFl((x) => ({ ...x, h: v }))} /> },
        { key: 'weight', title: 'Weight range', active: fl.w[0] > W_MIN || fl.w[1] < W_MAX ? 1 : 0, node: <RangeSlider label="Weight range" min={W_MIN} max={W_MAX} step={1} unit="kg" value={fl.w} onChange={(v) => setFl((x) => ({ ...x, w: v }))} /> },
        { key: 'sort', title: 'Sort', active: sort !== 'default' ? 1 : 0, node: <ChoiceList value={sort} onPick={setSort} options={PLAN_SORTS} /> },
      ]} />
    {renameFor ? <RenameSheet name={renameFor.name} visible onClose={() => setRenameFor(null)} onSave={(name) => { const at = allPlans.findIndex((x) => x.id === renameFor.id); if (at >= 0) allPlans[at] = { ...renameFor, name, updated: new Date().toISOString() }; setList([...allPlans]); setRenameFor(null); showToast('Plan renamed'); }} /> : null}
    {deleteFor ? <ConfirmDelete p={deleteFor} onClose={() => setDeleteFor(null)} onDelete={() => remove(deleteFor)} /> : null}
    {attachFor ? <AttachPlanSheet plan={attachFor} visible onClose={() => setAttachFor(null)} onAttached={(ids) => setAttached((x) => ({ ...x, [attachFor.id]: [...(x[attachFor.id] ?? []), ...ids] }))} /> : null}
    </>
  );
}
