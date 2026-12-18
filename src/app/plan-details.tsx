import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { CalendarDays, ClipboardList, Gauge, TextCursorInput, Pencil, Ruler, Target, Users, Utensils } from 'lucide-react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { c, font } from '@/theme/tokens';
import { plans, PlanTileT } from '@/mock/data';
import { STRUCTURE } from '@/mock/structure';
import { Button } from '@/ui/primitives';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { RangeSlider } from '@/ui/RangeSlider';
import { CardEdge } from '@/ui/Glass';
import { Glow, PageHeader } from '@/ui/Shell';
import { goBack } from '@/ui/nav';
import { Chips, Label, toggle } from '@/components/PlanFormParts';
import { useStore } from '@/state/store';
import { RenameSheet } from '@/components/RenameSheet';

// A plan's details, a card for each thing it was made with, the way the reassessment shows what is on file:
// the title and a round pencil in the corner, the value below. The pencil opens a small sheet for that card alone.
// Saving changes the plan's label only: the days and exercises stay as they are, and members who already have the plan keep their own copy.
const GOALS_WORKOUT = ['Weight loss', 'Muscle gain', 'Lean body', 'Strength', 'Flexibility', 'Agility', 'General fitness'];
const GOALS_DIET = ['Weight loss', 'Muscle gain', 'Weight gain', 'Disease management', 'General fitness'];
const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const FOODS = ['Veg', 'Eggetarian', 'Non-veg', 'Vegan'];
const GENDERS = ['Male', 'Female', 'Other'] as const;
const AGES = ['Any', '18-25', '25-30', '30-45', '45-60', '60+'];
const H_MIN = 130, H_MAX = 210, W_MIN = 30, W_MAX = 130;
const DEFAULT_WHO: NonNullable<PlanTileT['who']> = { gender: 'Male', age: 'Any', h: [H_MIN, H_MAX], w: [W_MIN, W_MAX] };
const GENDER_WORD = { Male: 'Men', Female: 'Women', Other: 'Other' } as const;
type Part = 'goal' | 'level' | 'food' | 'who' | 'body';

function stamp(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
}

/** The round pencil that opens the editor of a card. */
function EditBtn({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={6} onPress={onPress} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
      <Pencil size={16} color={c.ink} />
    </Pressable>
  );
}

/** A card: the title on top, the pencil in the corner (when it can be changed), then what is on file. */
function Detail({ title, Icon, onEdit, children }: { title: string; Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>; onEdit?: () => void; children: React.ReactNode }) {
  return (
    <View style={{ borderRadius: 24, backgroundColor: c.card, padding: 16, gap: 14, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Icon size={20} color={c.muted} strokeWidth={1.5} />
        <Text accessibilityRole="header" style={{ flex: 1, fontFamily: font.geist400, fontSize: 17, lineHeight: 24, color: c.ink }}>{title}</Text>
        {onEdit ? <EditBtn label={'Edit ' + title.toLowerCase()} onPress={onEdit} /> : null}
      </View>
      {children}
      <CardEdge radius={24} />
    </View>
  );
}

/** A word or a number on a quiet tile with its label above. */
function Stat({ k, v, big }: { k: string; v: string; big?: boolean }) {
  return (
    <View style={{ flex: 1, minWidth: 130, borderRadius: 16, backgroundColor: c.surface2, paddingVertical: 12, paddingHorizontal: 14, gap: 2 }}>
      <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>{k}</Text>
      <Text style={{ fontFamily: font.geist600, fontSize: big ? 20 : 16, lineHeight: big ? 27 : 23, letterSpacing: big ? -0.3 : 0, color: c.ink }}>{v}</Text>
    </View>
  );
}

/** One line in a card: what it is, its value and, when it can be changed, the pencil of its own. */
function Line({ k, v, onEdit, first }: { k: string; v: string; onEdit?: () => void; first?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: first ? 0 : 14, borderTopWidth: first ? 0 : 1, borderTopColor: c.line, minHeight: first ? 0 : 58 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: c.muted }}>{k}</Text>
        <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 23, color: c.ink }}>{v}</Text>
      </View>
      {onEdit ? (
        <Pressable accessibilityRole="button" accessibilityLabel={'Edit ' + k.toLowerCase()} hitSlop={6} onPress={onEdit} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
          <Pencil size={14} color={c.ink} />
        </Pressable>
      ) : null}
    </View>
  );
}

export default function PlanDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ins = useSafeAreaInsets();
  const { showToast } = useStore();
  const [, bump] = useState(0); // a saved detail changes the plan in place, so the page draws again
  const plan = plans.find((p) => p.id === id);
  const [part, setPart] = useState<Part | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [scrolled, setScrolled] = useState(false); // once the big heading has scrolled away, the title moves up into the header
  const [goal, setGoal] = useState(plan?.goal ?? '');
  const [level, setLevel] = useState<string>(plan?.level ?? 'Beginner');
  const [food, setFood] = useState<string[]>(plan?.foodPref ?? []);
  const [who, setWho] = useState(plan?.who ?? DEFAULT_WHO);
  const top = Math.max(ins.top, 0) + 8 + 56 + 12;
  if (!plan) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <PageHeader onBack={() => goBack('/plans-page')} />
      </View>
    );
  }
  const diet = plan.kind === 'diet';
  const whoNow = plan.who ?? DEFAULT_WHO;
  const weeks = STRUCTURE[plan.id]?.phases.reduce((a, x) => a + x.weeks, 0) ?? 0;
  const open = (p: Part) => { setGoal(plan.goal ?? ''); setLevel(plan.level ?? 'Beginner'); setFood(plan.foodPref ?? []); setWho(whoNow); setPart(p); };
  const changed = part === 'goal' ? goal !== (plan.goal ?? '')
    : part === 'level' ? level !== (plan.level ?? 'Beginner')
    : part === 'food' ? food.join() !== (plan.foodPref ?? []).join()
    : part === 'who' ? who.gender !== whoNow.gender || who.age !== whoNow.age
    : JSON.stringify([who.h, who.w]) !== JSON.stringify([whoNow.h, whoNow.w]);
  const save = () => {
    const next: PlanTileT = { ...plan, updated: new Date().toISOString() };
    if (part === 'goal') next.goal = goal;
    if (part === 'level') next.level = level as PlanTileT['level'];
    if (part === 'food') next.foodPref = food;
    if (part === 'who') next.who = { ...whoNow, gender: who.gender, age: who.age };
    if (part === 'body') next.who = { ...whoNow, h: who.h, w: who.w };
    const at = plans.findIndex((x) => x.id === plan.id);
    if (at >= 0) plans[at] = next;
    setPart(null);
    showToast('Details saved');
    bump((n) => n + 1);
  };
  const given = plan.status.startsWith('Given');
  const titles: Record<Part, string> = { goal: 'Goal', level: 'Level', food: 'Food type', who: 'Made for', body: 'Height and weight' };
  const editor = () => {
    if (part === 'goal') return <Chips wrap items={diet ? GOALS_DIET : GOALS_WORKOUT} on={[goal]} onPick={setGoal} />;
    if (part === 'level') return <Chips wrap items={LEVELS} on={[level]} onPick={setLevel} />;
    if (part === 'food') return <><Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>Pick all that apply.</Text><Chips wrap items={FOODS} on={food} onPick={(v) => setFood((f) => toggle(f, v))} /></>;
    if (part === 'who') {
      return (
        <View style={{ gap: 20 }}>
          <View><Label>Gender</Label><Chips wrap items={[...GENDERS]} on={[who.gender]} onPick={(v) => setWho((w) => ({ ...w, gender: v as typeof who.gender }))} /></View>
          <View><Label>Age range</Label><Chips wrap items={AGES.map((a) => (a === 'Any' ? 'Any age' : a + ' yrs'))} on={[who.age === 'Any' ? 'Any age' : who.age + ' yrs']} onPick={(v) => setWho((w) => ({ ...w, age: v === 'Any age' ? 'Any' : v.replace(' yrs', '') }))} /></View>
        </View>
      );
    }
    return (
      <View style={{ gap: 20 }}>
        <RangeSlider label="Height range" min={H_MIN} max={H_MAX} step={1} unit="cm" value={who.h} onChange={(v) => setWho((w) => ({ ...w, h: v }))} />
        <RangeSlider label="Weight range" min={W_MIN} max={W_MAX} step={1} unit="kg" value={who.w} onChange={(v) => setWho((w) => ({ ...w, w: v }))} />
      </View>
    );
  };
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Glow k="dashboard" leftOnly />
      <ScrollView showsVerticalScrollIndicator={false} scrollEventThrottle={32} onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y > 130)} contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 16, paddingBottom: 60, gap: 12 }}>
        <Animated.View entering={FadeIn.duration(180)} style={{ gap: 12 }}>
          <View style={{ gap: 4, marginBottom: 12 }}>
            <View style={{ width: 84, height: 84, borderRadius: 28, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
              <ClipboardList size={44} strokeWidth={1.7} color={c.accent} />
            </View>
            <Text accessibilityRole="header" style={{ fontFamily: font.outfit600, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink }}>Plan details</Text>
            <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 22, color: c.muted }}>{plan.name}</Text>
          </View>
          <Detail title="Plan name" Icon={TextCursorInput} onEdit={() => setRenaming(true)}>
            <Text style={{ fontFamily: font.geist600, fontSize: 22, lineHeight: 29, letterSpacing: -0.4, color: c.ink }}>{plan.name}</Text>
          </Detail>
          {plan.goal ? (
            <Detail title="Goal" Icon={Target} onEdit={() => open('goal')}>
              <Text style={{ fontFamily: font.geist600, fontSize: 22, lineHeight: 29, letterSpacing: -0.4, color: c.ink }}>{plan.goal}</Text>
            </Detail>
          ) : null}
          {diet ? (
            <Detail title="Food type" Icon={Utensils} onEdit={() => open('food')}>
              <Text style={{ fontFamily: font.geist600, fontSize: 22, lineHeight: 29, letterSpacing: -0.4, color: c.ink }}>{plan.foodPref?.length ? plan.foodPref.join(', ') : 'Not set'}</Text>
            </Detail>
          ) : (
            <Detail title="Level" Icon={Gauge} onEdit={() => open('level')}>
              <Text style={{ fontFamily: font.geist600, fontSize: 22, lineHeight: 29, letterSpacing: -0.4, color: c.ink }}>{plan.level ?? 'Not set'}</Text>
            </Detail>
          )}
          <Detail title="Made for" Icon={Users} onEdit={() => open('who')}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Stat k="Gender" v={GENDER_WORD[whoNow.gender]} big />
              <Stat k="Age" v={whoNow.age === 'Any' ? 'Any age' : whoNow.age + ' yrs'} big />
            </View>
          </Detail>
          <Detail title="Height and weight" Icon={Ruler} onEdit={() => open('body')}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Stat k="Height" v={whoNow.h[0] + '-' + whoNow.h[1] + ' cm'} big />
              <Stat k="Weight" v={whoNow.w[0] + '-' + whoNow.w[1] + ' kg'} big />
            </View>
          </Detail>
          <Detail title="About this plan" Icon={CalendarDays}>
            <View style={{ gap: 14 }}>
              {weeks ? <Line first k="Duration" v={weeks + (weeks === 1 ? ' week' : ' weeks')} /> : null}
              {!diet ? <Line first={!weeks} k="Training days" v={plan.days + (plan.days === 1 ? ' day' : ' days') + ' a week'} /> : null}
              {plan.updated ? <Line first={!weeks && diet} k="Last updated" v={stamp(plan.updated)} /> : null}
            </View>
          </Detail>
        </Animated.View>
      </ScrollView>
      <PageHeader title={scrolled ? 'Plan details' : undefined} sub={scrolled ? plan.name : undefined} onBack={() => goBack('/plans-page')} />
      {renaming ? <RenameSheet name={plan.name} visible onClose={() => setRenaming(false)} onSave={(name) => { const at = plans.findIndex((x) => x.id === plan.id); if (at >= 0) plans[at] = { ...plan, name, updated: new Date().toISOString() }; setRenaming(false); showToast('Plan renamed'); bump((n) => n + 1); }} /> : null}
      <Sheet visible={part !== null} onClose={() => setPart(null)}>
        <SheetTitle title={part ? titles[part] : ''} sub={plan.name} onClose={() => setPart(null)} />
        <View style={{ paddingHorizontal: 16, gap: 14, paddingBottom: 12 }}>
          {part ? editor() : null}
          {part === 'goal' || part === 'level' ? <Text accessibilityLiveRegion="polite" style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 20, color: changed ? c.amber : c.muted }}>{changed ? 'The days and exercises stay as they are. Draft again with AI if they should match.' : 'Only the details change. The days and exercises stay as they are.'}</Text> : null}
          {given ? <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>Members who already have this plan keep their own copy.</Text> : null}
          <Button label="Save" kind="white" height={52} disabled={!changed} onPress={save} />
        </View>
      </Sheet>
    </View>
  );
}
