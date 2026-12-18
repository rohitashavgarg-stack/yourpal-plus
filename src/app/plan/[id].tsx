import React, { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { X, Info, Apple, ArrowDown, Hourglass, ArrowUp, RefreshCw, Clock, Cookie, Flame, GripVertical, HeartPulse, StickyNote, Check, ChevronDown, ChevronLeft, ChevronRight, Coffee, Copy, Download, Dumbbell, Layers, Link2, Minus, MoreHorizontal, Moon, Pencil, PersonStanding, Plus, Repeat, Sun, Timer, Trash2 } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { dayExercises, library, plans, Exercise } from '@/mock/data';
import { defaultMeals, FoodItem, Meal, STRUCTURE } from '@/mock/structure';
import { EXERCISES, findExercise } from '@/mock/exercises';
import { GOAL_ICON } from '@/ui/goalIcons';
import { ExerciseForm } from '@/components/ExerciseForm';
import { ContextMenu, MenuItem } from '@/ui/ContextMenu';
import { NativeMenu, hasNativeMenu } from '@/ui/NativeMenu';
import { CardEdge, LiquidSurface } from '@/ui/Glass';
import { StateCard } from '@/ui/StateCard';
import { DaySummary, MacroSplit, MacroText, eff, sumOf, macrosOfLib } from '@/components/DietParts';
import { FOOD_CATS, foodLibrary, FoodCat, fmtQty, qtyOf } from '@/mock/foods';
import { memberById, memberPlanKey, useStore } from '@/state/store';
import { Button, Card, Chip, ProgressBar, Txt } from '@/ui/primitives';
import { Field, NoteField } from '@/ui/Field';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { AttachPlanSheet } from '@/components/AttachPlanSheet';
import { goBack } from '@/ui/nav';
import { Segmented } from '@/ui/Segmented';
import { BottomAction, GlassBtn, Glow, PageHeader } from '@/ui/Shell';
import { LiquidMorph } from '@/ui/LiquidMorph';
import { haptic } from '@/ui/haptic';
import { created } from '@/mock/created';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import RAnimated, { LinearTransition, SlideOutLeft, interpolate, interpolateColor, runOnJS, useAnimatedReaction, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { ProgressiveBlur } from '@/ui/Glass';
import { SetEntry } from '@/components/SetEntry';
import { PlanDateSheet } from '@/components/PlanDateSheet';

const DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MEAL_NAMES = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];
const WEEK_START = 16; // Monday 16 Nov 2026, used only for a member's own plan

function Round({ label, Icon, big, onPress }: { label: string; Icon: React.ComponentType<{ size?: number; color?: string }>; big?: boolean; onPress: () => void }) {
  const s = big ? 64 : 56;
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ width: s, height: s, borderRadius: s / 2, backgroundColor: big ? c.white : c.surface2, alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={24} color={big ? c.dark : c.ink} />
      </Pressable>
      <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 16, color: c.ink }}>{label}</Text>
    </View>
  );
}

function StepRow({ label, value, onMinus, onPlus, minusOff, plusOff }: { label: string; value: string; onMinus: () => void; onPlus: () => void; minusOff?: boolean; plusOff?: boolean }) {
  const btn = (Icon: typeof Plus, press: () => void, off: boolean | undefined, name: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={name + ' ' + label} disabled={off} onPress={press} hitSlop={6} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', opacity: off ? 0.4 : 1 }}>
      <Icon size={16} color={c.ink} />
    </Pressable>
  );
  return (
    <View style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Text style={{ flex: 1, fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.ink }}>{label}</Text>
      {btn(Minus, onMinus, minusOff, 'Less')}
      <Text style={{ minWidth: 72, textAlign: 'center', fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{value}</Text>
      {btn(Plus, onPlus, plusOff, 'More')}
    </View>
  );
}

// Warm-up and cool-down are light work: a name and how long, no set tables. They sit quietly above and below the main exercises.
type LightUnit = 'sec' | 'min' | 'reps';
type Light = { id: string; name: string; detail: string; sets: number; amt: number; unit: LightUnit; note: string };
// "30 sec each side" -> 1 set of 30 seconds, noted "each side"; the line a row shows is built back from the parts, as in "3 x 30 sec each side"
const parseLight = (detail: string): Pick<Light, 'sets' | 'amt' | 'unit' | 'note'> => {
  const m = /^(\d+)\s*(sec|min|reps)?\s*(.*)$/.exec(detail.trim());
  return m ? { sets: 1, amt: +m[1], unit: (m[2] as LightUnit) ?? 'reps', note: m[3] } : { sets: 1, amt: 30, unit: 'sec', note: detail.trim() };
};
const lightLine = (l: Pick<Light, 'sets' | 'amt' | 'unit' | 'note'>) => (l.sets > 1 ? l.sets + ' x ' : '') + l.amt + ' ' + l.unit + (l.note ? ' ' + l.note : '');
const mk = (x: { name: string; detail: string }): Light => { const p = parseLight(x.detail); return { ...x, ...p, detail: lightLine(p), id: 'l' + Math.random().toString(36).slice(2, 7) }; };
const fromLib = (id: string): { name: string; detail: string } => {
  const l = library.find((x) => x.id === id) ?? EXERCISES.find((x) => x.id === id)!;
  return { name: l.name, detail: ('detail' in l ? l.detail : undefined) ?? '' };
};

const toExercise = (libId: string): Exercise => {
  const l = EXERCISES.find((x) => x.id === libId) ?? library.find((x) => x.id === libId)!;
  const t = 'type' in l ? l.type : undefined;
  const bw = l.equipment === 'Bodyweight' || l.equipment === 'Cardio machine';
  // planks, stretches and cardio are done for time, the rest by reps
  const timed = 'timed' in l && l.timed ? true : t === 'Core' ? !('custom' in l && l.custom) && /Plank|Wall Sit|Dead Bug|Bird Dog/.test(l.name) : t === 'Mobility' || t === 'Cardio';
  const type: Exercise['type'] = timed ? 'Timed' : bw ? 'Bodyweight' : 'Weighted';
  const set = timed ? { w: 0, r: 45, rest: 45 } : bw ? { w: 0, r: 12, rest: 60 } : { w: 20, r: 10, rest: 90 };
  return { id: l.id + '-' + Math.random().toString(36).slice(2, 6), name: l.name, muscles: l.muscles, type, sets: [1, 2, 3].map(() => ({ ...set })) };
};

// The grip on a food card. Press it and drag: the card follows the finger and the meal under it lights up; let go over a meal to move the food there.
// a swipe pulled past this far deletes the food when it is let go
const FULL_SWIPE = 190;
const fullSwipe = { on: false };
// Stage 1 (a short swipe): Replace and Remove sit side by side at the right wall, 48 px each.
// Stage 2 (pulled on): Replace fades away, Remove grows leftwards to fill the pull, turns red and shows its name.
const OPEN = 130; // how far a short swipe opens the strip
const S2 = OPEN + 8; // stage 2 starts a little past it, so a short swipe never tints the button
function SwipeActions({ translation, name, onReplace, onDelete }: { translation: SharedValue<number>; name: string; onReplace: () => void; onDelete: () => void }) {
  useAnimatedReaction(() => translation.value < -FULL_SWIPE, (now, prev) => { if (now !== prev) { runOnJS(setFull)(now); } }, []);
  const rep = useAnimatedStyle(() => ({ opacity: interpolate(-translation.value, [S2, S2 + 18], [1, 0], 'clamp') }));
  // the button grows and turns red as you pull on; the trash icon stays as it is and the name slides in beside it
  const del = useAnimatedStyle(() => ({ width: 48 + Math.max(0, -translation.value - S2), backgroundColor: interpolateColor(-translation.value, [S2, FULL_SWIPE], [c.surface3, c.red]) }));
  const tint = useAnimatedStyle(() => ({ opacity: interpolate(-translation.value, [S2, FULL_SWIPE], [0, 1], 'clamp') }));
  const word = useAnimatedStyle(() => {
    const k = interpolate(-translation.value, [S2 + 20, FULL_SWIPE], [0, 1], 'clamp');
    return { opacity: k, width: k * 58, marginLeft: k * 8 };
  });
  return (
    <View style={{ width: OPEN }}>
      <RAnimated.View style={[{ position: 'absolute', right: 72, top: '50%', marginTop: -24, width: 48, height: 48 }, rep]}>
        <Pressable accessibilityRole="button" accessibilityLabel={'Replace ' + name} onPress={onReplace} style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' }}>
          <Repeat size={20} color={c.bg} />
        </Pressable>
      </RAnimated.View>
      <RAnimated.View style={[{ position: 'absolute', right: 16, top: '50%', marginTop: -24, height: 48, borderRadius: 16, overflow: 'hidden' }, del]}>
        <Pressable accessibilityRole="button" accessibilityLabel={'Remove ' + name} onPress={onDelete} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 20, height: 20 }}>
            <Trash2 size={20} color={c.red} />
            <RAnimated.View style={[{ position: 'absolute', top: 0, left: 0 }, tint]}><Trash2 size={20} color={c.white} /></RAnimated.View>
          </View>
          <RAnimated.View style={[{ overflow: 'hidden' }, word]}>
            <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.white }}>Remove</Text>
          </RAnimated.View>
        </Pressable>
      </RAnimated.View>
    </View>
  );
}
const setFull = (v: boolean) => { fullSwipe.on = v; if (v) haptic.warn(); };
function DragHandle({ onStart, onMove, onEnd, label = 'Drag to another meal' }: { onStart: (pageY: number) => void; onMove: (dy: number) => void; onEnd: (dy: number) => void; label?: string }) {
  const cb = useRef({ onStart, onMove, onEnd });
  cb.current = { onStart, onMove, onEnd };
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => cb.current.onStart(e.nativeEvent.pageY),
      onPanResponderMove: (_, g) => cb.current.onMove(g.dy),
      onPanResponderRelease: (_, g) => cb.current.onEnd(g.dy),
      onPanResponderTerminate: (_, g) => cb.current.onEnd(g.dy),
    }),
  ).current;
  return (
    <View {...pan.panHandlers} accessibilityRole="adjustable" accessibilityLabel={label} style={{ width: 24, height: 32, marginLeft: -4, alignItems: 'center', justifyContent: 'center', cursor: 'grab', userSelect: 'none', touchAction: 'none' } as never}>
      <GripVertical size={16} color={c.muted} />
    </View>
  );
}

export default function PlanEditor() {
  // a new plan made from the Plans list arrives with its name, goal, level and length already chosen
  const { id, kind, m: memberParam, name: nameParam, goal: goalParam, level: levelParam, weeks: weeksParam, food: foodParam, cycle: cycleParam, edit: editParam } = useLocalSearchParams<{ id: string; edit?: string; kind?: string; m?: string; name?: string; goal?: string; level?: string; weeks?: string; food?: string; cycle?: string }>();
  const memberMode = !!memberParam;
  // A workout runs in cycles of N days (7 unless the trainer chose another length). The first cycle is built by hand, the next ones repeat it.
  const N = memberMode ? 7 : Math.max(1, Math.min(42, parseInt(cycleParam ?? '7', 10) || 7));
  const { variant, openSheet, pickerCb, showToast, setPickerKind, setPickerSwitch, memberPlans } = useStore();
  const ins = useSafeAreaInsets();
  // the three dots of a member's plan: Edit plan opens the steps the plan was made with (as on the member page); Download starts at once
  const editSteps = () => {
    const kd = diet ? 'diet' : 'workout';
    const origin = memberPlans[memberPlanKey(memberParam as string, kd)]?.origin ?? (plans.find((p) => p.id === id)?.ai ? 'ai' : 'hand');
    router.push(((origin === 'ai' ? '/draft' : '/new-plan') + '?edit=1&kind=' + kd + '&m=' + memberParam + '&plan=' + id) as never);
  };
  const downloadPdf = () => {
    showToast('Downloading…');
    setTimeout(() => showToast('File saved to Downloads'), 1400);
  };
  const plan = plans.find((p) => p.id === id);
  const diet = plan ? plan.kind === 'diet' : kind === 'diet';
  const U = diet || memberMode ? (N === 7 ? 'Week' : 'Cycle') : 'Cycle';
  const u = U.toLowerCase();
  const cyc = !diet && !memberMode; // the day strip is drawn cycle by cycle, with the progression between them
  const struct = plan ? STRUCTURE[plan.id] : undefined;
  const baseWeeks = struct ? struct.phases.reduce((a, x) => a + x.weeks, 0) : 8;
  // The trainer builds week 1. The other weeks repeat it, and a workout can add weight and reps as the weeks go by.
  const [rp, setRp] = useState({ weeks: weeksParam && parseInt(weeksParam, 10) ? parseInt(weeksParam, 10) : baseWeeks, every: 1, kg: 2.5, reps: 1 });
  const [rpOpen, setRpOpen] = useState(false);
  const weeks = rp.weeks;
  // Progression: after cycle c the weight and reps go up, when c is a multiple of "every" and the plan goes on. Shown on the strip between the cycles.
  const progAfter = (cy: number) => cyc && (rp.kg > 0 || rp.reps > 0) && cy + 1 < weeks && (cy + 1) % rp.every === 0;
  const PILL_W = 44; // the pill that starts a cycle: the cycle icon with its number
  const PROG_W = 58; // the progression marker between two cycles
  const stripX = (w: number, d: number) => {
    if (!cyc && memberMode) { const n = (w - 1) * N + d; return n * 60 + 62 * (1 + (WEEK_START + n > 30 ? 1 : 0) + (WEEK_START + n > 61 ? 1 : 0)); } // the days are 54 wide, and a month pill comes before the first day and before 1 Dec
    if (!cyc) return ((w - 1) * N + d) * 58;
    let x = 0;
    for (let k = 0; k < w - 1; k++) x += PILL_W + 6 + N * 58 + (progAfter(k) ? PROG_W + 6 : 0);
    return x + PILL_W + 6 + d * 58;
  };

  // One entry per weekday: exercises for a workout plan, meals for a diet plan. A new plan starts empty and is built by hand.
  // A workout plan has two slots for every day (a day can hold two workouts, as in the member app): slot = day * 2 + which workout.
  const [exBase, setExBase] = useState<Exercise[][]>(() => Array.from({ length: N * 2 }, (_, k) => (k % 2 === 0 && struct?.days[k / 2] ? dayExercises.map((e) => ({ ...e })) : [])));
  const [mealBase, setMealBase] = useState<Meal[][]>(() => Array.from({ length: N }, (_, i) => (struct?.days[i] ? defaultMeals() : [])));
  const [day, setDay] = useState(0);
  const [dateOpen, setDateOpen] = useState(false); // the date picker that jumps to a day of a member's plan
  const [sess, setSess] = useState(0); // which workout of the day (0 or 1)
  const [week, setWeek] = useState(1);
  const [saving, setSaving] = useState(false);
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [foodFor, setFoodFor] = useState<null | { meal: string | 'new' }>(null);
  const [foodName, setFoodName] = useState('');
  const [foodKcal, setFoodKcal] = useState('');
  const [mealName, setMealName] = useState('Breakfast');
  const [foodTab, setFoodTab] = useState<'library' | 'custom'>('library');
  const [foodQuery, setFoodQuery] = useState('');
  const [foodCat, setFoodCat] = useState<FoodCat | 'All'>('All');
  const [picked, setPicked] = useState<string[]>([]);
  const [menuFor, setMenuFor] = useState<null | string>(null); // an exercise's menu
  const [editFor, setEditFor] = useState<null | string>(null); // the exercise being edited
  const [mealAsk, setMealAsk] = useState(false); // the small question that asks for a new meal's name
  const [newMealName, setNewMealName] = useState('');
  // the three dots of a meal: which meal's menu is open, and which meal a time, a new name, a note or a copy is for
  const [mealMenu, setMealMenu] = useState<null | string>(null);
  const [timeFor, setTimeFor] = useState<null | string>(null);
  const [renameFor, setRenameFor] = useState<null | string>(null);
  const [noteFor, setNoteFor] = useState<null | string>(null);
  // the workout tip on a meal (for example, a 10 minute walk after it): which meal it is being written for
  const [tipFor, setTipFor] = useState<null | string>(null);
  const [copyFor, setCopyFor] = useState<null | string>(null);
  const [mealText, setMealText] = useState('');
  // a long press on a day: its menu, which day is asking to copy from another, and which days are marked as a rest day (workout) or a cheat day (diet)
  const [dayMenu, setDayMenu] = useState<null | number>(null);
  const [copyFromFor, setCopyFromFor] = useState<null | number>(null);
  const [flagBase, setFlagBase] = useState<Record<number, 'rest' | 'cheat' | undefined>>({});
  // the three dots of a food: its menu, the food being edited (a draft of its fields) and the food being copied to another meal
  const [foodMenu, setFoodMenu] = useState<null | string>(null); // "mealId:foodId"
  // a food being dragged: where it came from, how far it has moved and which meal is under it
  const [drag, setDrag] = useState<null | { mealId: string; foodId: string; dy: number; over: string | null }>(null);
  const mealRefs = useRef<Record<string, { measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => void } | null>>({});
  const mealRects = useRef<Record<string, { y: number; h: number }>>({});
  const dragStartY = useRef(0);
  const [copyFood, setCopyFood] = useState<null | { mealId: string; foodId: string }>(null);
  const [copyDays, setCopyDays] = useState<number[]>([]);
  const [warmBase, setWarmBase] = useState<Light[][]>(() => Array.from({ length: N * 2 }, (_, k) => (k % 2 === 0 && struct?.days[k / 2] && !diet ? [mk(fromLib('w1')), mk(fromLib('w2'))] : [])));
  const [coolBase, setCoolBase] = useState<Light[][]>(() => Array.from({ length: N * 2 }, (_, k) => (k % 2 === 0 && struct?.days[k / 2] && !diet ? [mk(fromLib('c1')), mk(fromLib('c2'))] : [])));
  // Cycle 1 is built by hand. Every other cycle starts as a copy of it (with the progression added). A change made on a day in another cycle
  // belongs to that day only: it is kept here, under "cycle:day", and the other days and cycles do not see it.
  type Flag = 'rest' | 'cheat' | undefined;
  type Ovr = { ex: Record<string, Exercise[]>; warm: Record<string, Light[]>; cool: Record<string, Light[]>; meals: Record<string, Meal[]>; flags: Record<string, 'rest' | 'cheat' | 'none'> };
  const [ovr, setOvr] = useState<Ovr>({ ex: {}, warm: {}, cool: {}, meals: {}, flags: {} });
  const stepAt = (w: number) => Math.floor((w - 1) / rp.every);
  const progEx = (list: Exercise[], w: number): Exercise[] => (stepAt(w) === 0 ? list : list.map((e) => ({ ...e, sets: e.sets.map((x) => ({ ...x, w: e.type === 'Weighted' ? x.w + stepAt(w) * rp.kg : x.w, r: e.type === 'Timed' ? x.r : x.r + stepAt(w) * rp.reps })) })));
  const exFor = (w: number, i: number) => ovr.ex[w + ':' + i] ?? (w === 1 ? exBase[i] : progEx(exBase[i], w));
  const mealFor = (w: number, d: number) => ovr.meals[w + ':' + d] ?? mealBase[d];
  const flagOf = (w: number, d: number): Flag => { const o = ovr.flags[w + ':' + d]; return o === 'none' ? undefined : o ?? flagBase[d]; };
  const hasDay = (w: number, d: number) => (diet ? mealFor(w, d).length > 0 : exFor(w, d * 2).length + exFor(w, d * 2 + 1).length > 0);
  // what the page works with: the days of the cycle on show
  const exDays = exBase.map((_, i) => exFor(week, i));
  const mealDays = mealBase.map((_, d) => mealFor(week, d));
  const warmDays = warmBase.map((x, i) => ovr.warm[week + ':' + i] ?? x);
  const coolDays = coolBase.map((x, i) => ovr.cool[week + ':' + i] ?? x);
  const dayFlags: Record<number, Flag> = {};
  for (let d = 0; d < N; d++) dayFlags[d] = flagOf(week, d);
  // Writing: in cycle 1 the stored days change. In another cycle only the days that were touched are kept apart.
  function layered<T>(kind: 'ex' | 'warm' | 'cool' | 'meals', view: T[][], setBase: React.Dispatch<React.SetStateAction<T[][]>>) {
    return (fn: (d: T[][]) => T[][]) => {
      if (week === 1) { setBase(fn); return; }
      const next = fn(view);
      setOvr((o) => {
        const m = { ...o[kind] } as Record<string, T[]>;
        next.forEach((x, i) => { if (x !== view[i]) m[week + ':' + i] = x; });
        return { ...o, [kind]: m } as Ovr;
      });
    };
  }
  const setExDays = layered<Exercise>('ex', exDays, setExBase);
  const setWarmDays = layered<Light>('warm', warmDays, setWarmBase);
  const setCoolDays = layered<Light>('cool', coolDays, setCoolBase);
  const setMealDays = layered<Meal>('meals', mealDays, setMealBase);
  const setDayFlags = (fn: (f: Record<number, Flag>) => Record<number, Flag>) => {
    if (week === 1) { setFlagBase(fn); return; }
    const next = fn(dayFlags);
    setOvr((o) => {
      const m = { ...o.flags };
      for (let d = 0; d < N; d++) if (next[d] !== dayFlags[d]) m[week + ':' + d] = next[d] ?? 'none';
      return { ...o, flags: m };
    });
  };
  const [pageMenu, setPageMenu] = useState(false);
  // A workout plan opened from a list shows its exercises to read; the Edit button in the header opens the same page to change them.
  // A new plan, an AI draft and a diet plan open ready to edit.
  // A plan opened from a list shows what it holds to read, and Edit in the header opens it for changes. A new plan and a fresh AI draft open ready to edit.
  const draftOpen = !plan || id === 'dr1' || kind === 'diet';
  const [editing, setEditing] = useState(draftOpen);
  const [fromView] = useState(!draftOpen); // opened to read first: Back and Done return to that page
  const viewing = !editing;
  // A new plan is named once, when it is saved, with a name suggested from the goal and length.
  const GOALS_WORKOUT = ['Weight loss', 'Muscle gain', 'Lean body', 'Strength', 'Flexibility', 'Agility', 'General fitness'];
  const GOALS_DIET = ['Weight loss', 'Muscle gain', 'Weight gain', 'Disease management', 'General fitness'];
  const GOALS = diet ? GOALS_DIET : GOALS_WORKOUT;
  const [nameOpen, setNameOpen] = useState(false);
  const [attachOpen, setAttachOpen] = useState(false);
  const [planGoal, setPlanGoal] = useState(goalParam || 'Weight loss');
  const [planWeeks, setPlanWeeks] = useState(weeksParam || '8 weeks');
  const [planLevel, setPlanLevel] = useState(levelParam || 'Intermediate');
  // a diet's food preference: from the steps, else from the plan itself, else Veg
  const FOODPREF = ['Veg', 'Eggetarian', 'Non-veg', 'Vegan'];
  const [foodPref, setFoodPref] = useState<string[]>(() => (foodParam ? foodParam.split(',').filter(Boolean) : plan?.foodPref?.length ? plan.foodPref : ['Veg']));
  const foodChips = (h: number, r: number, px: number) => (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {FOODPREF.map((x) => {
        const sel = foodPref.includes(x);
        return (
          <Pressable key={x} accessibilityRole="button" accessibilityState={{ selected: sel }} accessibilityLabel={x} onPress={() => setFoodPref((f) => (f.includes(x) ? (f.length === 1 ? f : f.filter((y) => y !== x)) : [...f, x]))} style={{ height: h, borderRadius: r, paddingHorizontal: px, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? c.white : c.surface, borderWidth: 1, borderColor: sel ? c.white : c.line }}>
            <Text style={{ fontFamily: font.geist500, fontSize: 14, color: sel ? c.dark : c.ink }}>{x}</Text>
          </Pressable>
        );
      })}
    </View>
  );
  const [planName, setPlanName] = useState(nameParam || '');
  const [nameTouched, setNameTouched] = useState(!!nameParam && nameParam !== (goalParam || 'Weight loss') + ', ' + (weeksParam || '8 weeks'));
  const [nameMode, setNameMode] = useState<'start' | 'details' | 'save'>('details');
  const suggested = planGoal + ', ' + planWeeks;
  // closing the sheet while a new plan is just starting cancels it: back to the list, without opening the builder
  const closeName = () => {
    setNameOpen(false);
    if (nameMode === 'start') goBack('/plans');
  };
  // a plan made by hand starts by asking for its name, goal and level. From the Plans list that is already done (the details
  // arrive with the link), so the builder opens straight away. Other ways in still ask here.
  useEffect(() => {
    if (!plan && !memberMode && !goalParam) {
      setPlanName(planGoal + ', ' + planWeeks);
      setNameMode('start');
      setNameOpen(true);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const save = () => {
    if (fromView) {
      showToast('Plan saved');
      setEditing(false);
      return;
    }
    if (!plan && !memberMode) {
      if (!planName.trim()) setPlanName(suggested);
      setNameMode('save');
      setNameOpen(true);
      return;
    }
    showToast(memberMode ? 'Plan saved for ' + memberById(memberParam as string).name.split(' ')[0] : 'Plan saved. Plans already given to members stay as they are');
    goBack('/plans');
  };
  const [compact, setCompact] = useState(false); // the week row folds away once the page is scrolled
  const [linked, setLinked] = useState<string[]>([]); // exercises joined to the one above as a superset
  // Edit opened from the read-only page: what the plan looked like when editing began, to tell if anything changed and to put it back on Discard
  const [kcalTarget, setKcalTarget] = useState(1800); // the calories a day this plan aims for
  const [macroPreset, setMacroPreset] = useState('Balanced'); // how the calories split into protein, carbs and fat
  const [snap, setSnap] = useState<null | { ex: Exercise[][]; warm: Light[][]; cool: Light[][]; rp: typeof rp; linked: string[]; meals: Meal[][]; kcal: number; preset: string; ovr: Ovr }>(null);
  const [leaveAsk, setLeaveAsk] = useState(false);
  // the Cancel button turns into the question: it grows from the button's own size and place, and shrinks back when closed
  const openLeave = () => setLeaveAsk(true);
  const closeLeave = () => setLeaveAsk(false);
  const startEdit = () => { setSnap({ ex: exBase, warm: warmBase, cool: coolBase, rp, linked, meals: mealBase, kcal: kcalTarget, preset: macroPreset, ovr }); setEditing(true); };
  // the Edit item in a plan's three dots on the Plans list opens the plan already in edit mode
  React.useEffect(() => { if (editParam === '1' && !draftOpen) startEdit(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const changed = !!snap && JSON.stringify([exBase, warmBase, coolBase, rp, linked, mealBase, kcalTarget, macroPreset, ovr]) !== JSON.stringify([snap.ex, snap.warm, snap.cool, snap.rp, snap.linked, snap.meals, snap.kcal, snap.preset, snap.ovr]);
  const discard = () => {
    if (snap) { setExBase(snap.ex); setWarmBase(snap.warm); setCoolBase(snap.cool); setRp(snap.rp); setLinked(snap.linked); setMealBase(snap.meals); setKcalTarget(snap.kcal); setMacroPreset(snap.preset); setOvr(snap.ovr); }
    setLeaveAsk(false);
    setEditing(false);
  };
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stripRef = useRef<any>(null); // eslint-disable-line
  const onSaving = () => {
    setSaving(true);
    if (t.current) clearTimeout(t.current);
    t.current = setTimeout(() => setSaving(false), 600);
  };
  useEffect(() => () => { if (t.current) clearTimeout(t.current); }, []);
  useEffect(() => {
    // on the first day of a cycle the cycle's pill stays in view too
    stripRef.current?.scrollTo({ x: Math.max(0, stripX(week, day) - (cyc && day === 0 ? PILL_W + 6 : 0) - 16), animated: true });
  }, [week, day]);

  const slot = diet ? day : day * 2 + sess;
  const hasSecond = !diet && exDays[day * 2 + 1].length > 0;
  const showTabs = !diet && !dayFlags[day] && (hasSecond || !viewing); // a single Workout 1 pill means nothing when the plan is only being read; the tabs show when the day has two workouts or the plan is being edited // Workout 1 and Workout 2 sit in the fixed header, so scrolling never puts them under the day strip
  const exs = exDays[slot];
  const dayTotals = sumOf(mealDays[day].flatMap((m) => m.items));
  const target = kcalTarget;
  const dayKcal = dayTotals.k;
  const meals = mealDays[day];
  const setExs = (fn: (s: Exercise[]) => Exercise[]) => { onSaving(); setExDays((d) => d.map((x, i) => (i === slot ? fn(x) : x))); };
  const setMeals = (fn: (s: Meal[]) => Meal[]) => { onSaving(); setMealDays((d) => d.map((x, i) => (i === day ? fn(x) : x))); };
  const has = (i: number) => (diet ? mealDays[i].length > 0 : exDays[i * 2].length > 0 || exDays[i * 2 + 1].length > 0);
  const label = struct?.days[day];
  const repeats = week > 1; // from the second week the plan repeats the first: shown as a note
  const locked = false; // ...and the day is edited just the same, since every week shares it
  const dn = (i: number) => (memberMode ? DAY[i] : 'Day ' + ((week - 1) * N + i + 1));
  const stepN = Math.floor((week - 1) / rp.every);
  const addKg = stepN * rp.kg;
  const addReps = stepN * rp.reps;
  const showEx = exs; // the progression is already in the days of a repeated cycle
  const lockedMsg = () => showToast(U + ' 1 sets the plan. Open ' + u + ' 1 to change it.');
  const dayTitle = diet ? (meals.length ? dn(day) + ', ' + dayKcal.toLocaleString() + ' kcal' : dn(day) + ', nothing planned') : hasSecond ? dn(day) + ', 2 workouts' : exs.length ? dn(day) + (label ? ', ' + label + ' day' : '') : dn(day) + ', rest day';

  // the library hands back one list: warm-up and cool-down picks go to their own lists for this day, the rest are main exercises
  const addPicked = (ids: string[], dest?: Record<string, 'main' | 'warm' | 'cool'>) => {
    const kindOf = (id: string) => dest?.[id] ?? library.find((l) => l.id === id)?.kind;
    const warmIds = ids.filter((id) => kindOf(id) === 'warm');
    const coolIds = ids.filter((id) => kindOf(id) === 'cool');
    const mainIds = ids.filter((id) => kindOf(id) !== 'warm' && kindOf(id) !== 'cool');
    if (mainIds.length) { setExs((s) => [...s, ...mainIds.map(toExercise)]); showToast('Added to ' + dn(day)); }
    if (warmIds.length) { onSaving(); setWarmDays((d) => d.map((arr, i) => (i === slot ? [...arr, ...warmIds.map((x) => mk(fromLib(x)))] : arr))); }
    if (coolIds.length) { onSaving(); setCoolDays((d) => d.map((arr, i) => (i === slot ? [...arr, ...coolIds.map((x) => mk(fromLib(x)))] : arr))); }
  };
  const addExercises = () => {
    if (locked) return lockedMsg();
    setPickerKind('main');
    setPickerSwitch(true);
    pickerCb.current = (ids, _x, _p, dest) => { addPicked(ids, dest); pickerCb.current = null; };
    router.push('/library' as never);
  };
  const copyFrom = () => {
    if (locked) return lockedMsg();
    const src = (diet ? mealDays : exDays).findIndex((x, i) => i !== (diet ? day : slot) && x.length > 0);
    if (src < 0) return showToast('No other day to copy from');
    if (diet) setMeals(() => mealDays[src].map((m) => ({ ...m, items: m.items.map((f) => ({ ...f })) })));
    else setExs(() => exDays[src].map((e) => ({ ...e, sets: e.sets.map((s) => ({ ...s })) })));
    showToast('Copied from ' + dn(diet ? src : Math.floor(src / 2)));
  };
  const removeSecond = () => {
    onSaving();
    setExDays((d) => d.map((x, i) => (i === day * 2 + 1 ? [] : x)));
    setWarmDays((d) => d.map((x, i) => (i === day * 2 + 1 ? [] : x)));
    setCoolDays((d) => d.map((x, i) => (i === day * 2 + 1 ? [] : x)));
    setSess(0);
    showToast('Second workout removed from ' + dn(day));
  };
  // Adding a meal only asks for its name, with a suggestion (the next of Breakfast, Lunch, Snack, Dinner that is not there yet). Foods are added to it after.
  const suggestMeal = () => ['Breakfast', 'Lunch', 'Snack', 'Dinner'].find((n) => !mealDays[day].some((m) => m.name === n)) ?? 'Meal ' + (mealDays[day].length + 1);
  // the first tap on a blank diet day makes Breakfast, Lunch and Dinner for real, then opens the food library for the one tapped
  const seedMeals = (open: string) => {
    if (locked) return lockedMsg();
    const made = ['Breakfast', 'Lunch', 'Dinner'].map((name) => ({ id: 'm' + Math.random().toString(36).slice(2, 6), name, time: '', items: [] as FoodItem[] }));
    setMeals(() => made);
    openFoods(made.find((m) => m.name === open)!.id);
  };
  const askMeal = () => { if (locked) return lockedMsg(); setNewMealName(suggestMeal()); setMealAsk(true); };
  const addMeal = () => {
    const name = newMealName.trim() || suggestMeal();
    setMeals((arr) => [...arr, { id: 'm' + Math.random().toString(36).slice(2, 6), name, time: '', items: [] }]);
    setMealAsk(false);
    showToast(name + ' added');
  };
  // The food library is its own page. It hands back the foods picked, and for a new meal the meal's name.
  const openFoods = (meal: string, replaceId?: string) => {
    pickerCb.current = (ids, name, por) => {
      const items: FoodItem[] = ids.map((id) => {
        const x = foodLibrary.find((y) => y.id === id)!;
        const m = macrosOfLib(x);
        // the amount set on the card in the food library scales the serving, calories and macros
        const k = por?.[id] ?? 1;
        const q = qtyOf(x.serving);
        return { id: 'f' + Math.random().toString(36).slice(2, 6), name: x.name, kcal: Math.round(x.kcal * k), p: Math.round(m.p * k), c: Math.round(m.c * k), f: Math.round(m.f * k), mark: x.mark, serving: q && k !== 1 ? fmtQty(Math.round(q.n * k * 100) / 100, q.word) : x.serving };
      });
      if (!items.length) return;
      if (meal === 'new') setMeals((m) => [...m, { id: 'm' + Math.random().toString(36).slice(2, 6), name: name || 'Meal', time: '', items }]);
      else if (replaceId) setMeals((m) => m.map((x) => (x.id === meal ? { ...x, items: x.items.flatMap((i) => (i.id === replaceId ? items : [i])) } : x)));
      else setMeals((m) => m.map((x) => (x.id === meal ? { ...x, items: [...x.items, ...items] } : x)));
      showToast(replaceId ? 'Food replaced' : items.length === 1 ? 'Food added' : items.length + ' foods added');
      pickerCb.current = null;
    };
    router.push(('/foods?meal=' + meal + (replaceId ? '&replace=1' : '')) as never);
  };

  const warm = warmDays[slot];
  const cool = coolDays[slot];
  const addLight = (kind: 'warm' | 'cool') => {
    if (locked) return lockedMsg();
    setPickerKind(kind);
    setPickerSwitch(true);
    pickerCb.current = (ids, _x, _p, dest) => { addPicked(ids, dest); pickerCb.current = null; };
    router.push('/library' as never);
  };
  const removeLight = (kind: 'warm' | 'cool', id: string) => {
    onSaving();
    (kind === 'warm' ? setWarmDays : setCoolDays)((d) => d.map((arr, i) => (i === slot ? arr.filter((x) => x.id !== id) : arr)));
  };
  // a warm-up or cool-down row opens a small bottom sheet for its sets and time or reps: light work, so no set table
  const [lightSheet, setLightSheet] = useState<null | { kind: 'warm' | 'cool'; id: string }>(null);
  const editLight = (kind: 'warm' | 'cool', id: string, patch: Partial<Pick<Light, 'sets' | 'amt' | 'unit'>>) => {
    onSaving();
    (kind === 'warm' ? setWarmDays : setCoolDays)((d) => d.map((arr, i) => (i === slot ? arr.map((x) => { if (x.id !== id) return x; const n = { ...x, ...patch }; return { ...n, detail: lightLine(n) }; }) : arr)));
  };
  const lightStep = (label: string, value: number, onChange: (n: number) => void, lo: number, hi: number, step: number) => (
    <View style={{ flex: 1, gap: 6 }}>
      <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 18, color: c.muted }}>{label}</Text>
      <View style={{ height: 48, borderRadius: 24, backgroundColor: c.surface2, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={'Less ' + label.toLowerCase()} onPress={() => { if (value > lo) { haptic.pick(); onChange(Math.max(lo, value - step)); } }} hitSlop={4} style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', opacity: value > lo ? 1 : 0.35 }}><Minus size={16} color={c.ink} /></Pressable>
        <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{value}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={'More ' + label.toLowerCase()} onPress={() => { if (value < hi) { haptic.pick(); onChange(Math.min(hi, value + step)); } }} hitSlop={4} style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', opacity: value < hi ? 1 : 0.35 }}><Plus size={16} color={c.ink} /></Pressable>
      </View>
    </View>
  );
  const renderLight = (kind: 'warm' | 'cool') => {
    const list = kind === 'warm' ? warm : cool;
    if ((locked || viewing) && !list.length) return null;
    const Ic = kind === 'warm' ? Flame : HeartPulse;
    const tone = kind === 'warm' ? '#F2B35B' : '#5AA8F5';
    return (
      <View key={kind} style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 }}>
          <Ic size={15} color={tone} />
          <Text style={{ fontFamily: font.geist600, fontSize: 12, lineHeight: 16, letterSpacing: 1.4, color: c.muted }}>{kind === 'warm' ? 'WARM-UP' : 'COOL-DOWN'}</Text>
        </View>
        <View style={{ borderRadius: 24, backgroundColor: c.card, paddingHorizontal: 16, paddingVertical: 8 }}>
          <CardEdge radius={24} />
          {list.map((x, i) => {
            return (
              <View key={x.id} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
                <View style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Pressable accessibilityRole="button" accessibilityLabel={x.name + ', ' + x.detail + (locked || viewing ? '' : ', edit')} disabled={locked || viewing} onPress={() => setLightSheet({ kind, id: x.id })} style={{ flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: tone }} />
                    <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist500, fontSize: 14.5, lineHeight: 20, color: c.ink }}>{x.name}</Text>
                    <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{x.detail}</Text>
                  </Pressable>
                  {!locked && !viewing ? (
                    <Pressable accessibilityRole="button" accessibilityLabel={'Remove ' + x.name} onPress={() => removeLight(kind, x.id)} hitSlop={6} style={{ width: 32, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                      <Trash2 size={15} color={c.muted} />
                    </Pressable>
                  ) : null}
                </View>
              </View>
            );
          })}
          {!locked && !viewing ? (
            <Pressable accessibilityRole="button" accessibilityLabel={kind === 'warm' ? 'Add warm-up' : 'Add cool-down'} onPress={() => addLight(kind)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, borderTopWidth: list.length ? 1 : 0, borderTopColor: c.line }}>
              <Plus size={15} color={c.accent} />
              <Text style={{ fontFamily: font.geist600, fontSize: 14, color: c.accent }}>{kind === 'warm' ? 'Add warm-up' : 'Add cool-down'}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  };

  // an exercise being dragged to a new place in the day: the card follows the finger, and where it lands is worked out from the heights of the cards it passes
  const [exDrag, setExDrag] = useState<null | { id: string; dy: number }>(null);
  const exH = useRef<Record<string, number>>({});
  const endExDrag = (id: string, dy: number) => {
    setExDrag(null);
    const from = exs.findIndex((e) => e.id === id);
    if (from < 0) return;
    let to = from;
    let left = dy;
    while (left > 0 && to < exs.length - 1) { const h = (exH.current[exs[to + 1].id] ?? 200) + 12; if (left < h / 2) break; left -= h; to += 1; }
    while (left < 0 && to > 0) { const h = (exH.current[exs[to - 1].id] ?? 200) + 12; if (-left < h / 2) break; left += h; to -= 1; }
    if (to === from) return;
    setExs((arr) => { const next = [...arr]; const [it] = next.splice(from, 1); next.splice(to, 0, it); return next; });
  };
  const exIndex = (id: string) => exs.findIndex((e) => e.id === id);
  const moveEx = (id: string, dir: -1 | 1) => {
    const i = exIndex(id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= exs.length) return;
    setExs((arr) => {
      const next = [...arr];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  };
  const pickFor = (apply: (ids: string[]) => void) => {
    setMenuFor(null);
    setPickerKind('main');
    setPickerSwitch(false);
    pickerCb.current = (ids) => {
      apply(ids);
      pickerCb.current = null;
    };
    router.push('/library' as never);
  };
  const replaceEx = (id: string) => pickFor((ids) => setExs((arr) => arr.map((e) => (e.id === id ? toExercise(ids[0]) : e)).concat(ids.slice(1).map(toExercise))));
  const duplicateEx = (id: string) => {
    setMenuFor(null);
    setExs((arr) => {
      const i = arr.findIndex((e) => e.id === id);
      const src = arr[i];
      const copy = { ...src, id: src.id + '-c' + Math.random().toString(36).slice(2, 5), sets: src.sets.map((x) => ({ ...x })) };
      return [...arr.slice(0, i + 1), copy, ...arr.slice(i + 1)];
    });
  };
  const removeEx = (id: string) => {
    setMenuFor(null);
    setExs((arr) => arr.filter((e) => e.id !== id));
  };
  const totalSets = exs.reduce((a, e) => a + e.sets.length, 0);
  const toggleLink = (id: string) => {
    const on = linked.includes(id);
    setLinked((x) => (on ? x.filter((y) => y !== id) : [...x, id]));
    setMenuFor(null);
    haptic.pick();
    showToast(on ? 'Superset removed' : 'Superset created');
  };
  // a tap anywhere outside an open menu closes it (the in-page scrim cannot reach the header, the day strip or the buttons at the bottom)
  const anyMenu = menuFor !== null || mealMenu !== null || foodMenu !== null;
  useEffect(() => {
    if (Platform.OS !== 'web' || !anyMenu || typeof document === 'undefined') return;
    const onDown = (e: Event) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest?.('[data-ctxmenu="1"]') || t?.closest?.('[aria-label^="Options for"]')) return;
      setMenuFor(null); setMealMenu(null); setFoodMenu(null);
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, [anyMenu]); // eslint-disable-line react-hooks/exhaustive-deps
  // an estimate of a day's training: about 40 seconds a set (a timed set runs its seconds) plus a minute's rest, and what the warm-up and cool-down list says
  const lightMin = (l: Light[]) => l.reduce((a, x) => a + x.sets * (x.unit === 'min' ? x.amt : x.unit === 'sec' ? x.amt / 60 : (x.amt * 3) / 60), 0);
  const mainMin = (l: Exercise[]) => l.reduce((a, e) => a + e.sets.reduce((s, st) => s + ((e.type === 'Timed' ? st.r : 40) + 60) / 60, 0), 0);
  const dayMainMin = !diet ? mainMin(exDays[day * 2]) + mainMin(exDays[day * 2 + 1]) : 0;
  const dayLightMin = !diet ? lightMin(warmDays[day * 2]) + lightMin(coolDays[day * 2]) + lightMin(warmDays[day * 2 + 1]) + lightMin(coolDays[day * 2 + 1]) : 0;
  const dayMin = Math.round(dayMainMin + dayLightMin);
  const dayBurn = Math.round((dayMainMin * 7 + dayLightMin * 4) / 5) * 5;

  const MEAL_ICON: Record<string, React.ComponentType<{ size?: number; color?: string }>> = { Breakfast: Coffee, Lunch: Sun, Snack: Apple, Dinner: Moon };

  // One exercise as a card, in the style of a workout builder: a picture tile, the name, a menu, the set table, then Stats and Add set.
  // the three dots of an exercise: what can be done with it
  // the exercise's own page in the library: its video, equipment, instructions and muscles
  const openDetails = (id: string) => {
    setMenuFor(null);
    const name = exs.find((e) => e.id === id)?.name;
    const lib = EXERCISES.find((x) => x.name === name) ?? library.find((x) => x.name === name);
    if (lib) router.push(('/exercise-detail?id=' + lib.id) as never);
    else showToast('No details for this exercise yet');
  };
  // Edit exercise opens the same page as the Edit button on an exercise's details; an exercise that is not in the library keeps the small sheet
  const editExercise = (id: string) => {
    setMenuFor(null);
    const name = exs.find((e) => e.id === id)?.name;
    const lib = EXERCISES.find((x) => x.name === name);
    if (lib && findExercise(lib.id)) router.push(('/exercise-new?id=' + lib.id) as never);
    else setEditFor(id);
  };
  const dotsY = useRef<Record<string, number>>({});
  const exMenu = (id: string): MenuItem[] => [
    { label: 'Open details', Icon: Info, onPress: () => openDetails(id) },
    { label: 'Edit exercise', Icon: Pencil, onPress: () => editExercise(id) },
    { label: 'Replace exercise', Icon: Repeat, onPress: () => replaceEx(id) },
    { label: 'Move up', Icon: ArrowUp, off: exIndex(id) <= 0, onPress: () => { moveEx(id, -1); setMenuFor(null); } },
    { label: 'Move down', Icon: ArrowDown, off: exIndex(id) >= exs.length - 1, onPress: () => { moveEx(id, 1); setMenuFor(null); } },
    { label: 'Duplicate', Icon: Copy, onPress: () => duplicateEx(id) },
    { label: 'Remove exercise', Icon: Trash2, onPress: () => removeEx(id), danger: true, dividerBefore: true },
  ];

  // an exercise belongs to a superset when it is joined to the one above, or the one below is joined to it: both get the same stroke
  // a superset is drawn as one container with a single stroke around all of its exercises
  const groupEx = (render: (e: Exercise, i: number) => React.ReactNode) => {
    const out: React.ReactNode[] = [];
    let i = 0;
    while (i < exs.length) {
      let j = i;
      while (j + 1 < exs.length && linked.includes(exs[j + 1].id)) j += 1;
      if (j === i) out.push(render(exs[i], i));
      else out.push(<View key={'ss' + exs[i].id} style={{ borderRadius: 30, borderWidth: 1.5, borderColor: c.accent, padding: 8, gap: 12 }}>{exs.slice(i, j + 1).map((e, k) => render(e, i + k))}</View>);
      i = j + 1;
    }
    return out;
  };

  // The same exercise to read only: the picture tile, the name, what it works, and one chip for each set. Nothing here can be changed.
  const renderView = (ex: Exercise, ei: number) => {
    const Ic = ex.type === 'Bodyweight' ? PersonStanding : ex.type === 'Timed' ? Timer : Dumbbell;
    const joined = linked.includes(ex.id);
    const weighted = ex.type === 'Weighted';
    const timed = ex.type === 'Timed';
    return (
      <View key={ex.id} accessible accessibilityLabel={ex.name + ', ' + ex.muscles + ', ' + ex.sets.length + ' sets'} style={{ borderRadius: 24, backgroundColor: c.card, overflow: 'hidden', padding: 16, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: 'rgba(47,107,234,0.14)', alignItems: 'center', justifyContent: 'center' }}>
            <Ic size={24} color={c.accent} />
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Text numberOfLines={2} style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 23, letterSpacing: -0.2, color: c.ink }}>{ex.name}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {ex.muscles.split(',').map((x) => x.trim()).filter(Boolean).map((x) => (
                <View key={x} style={{ height: 22, borderRadius: 11, paddingHorizontal: 9, backgroundColor: c.surface2, justifyContent: 'center' }}>
                  <Text style={{ fontFamily: font.geist500, fontSize: 11.5, color: c.muted }}>{x}</Text>
                </View>
              ))}
              <View style={{ height: 22, borderRadius: 11, paddingHorizontal: 9, backgroundColor: 'rgba(47,107,234,0.14)', justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 11.5, color: c.accent }}>{ex.type}</Text>
              </View>
            </View>
          </View>
        </View>
        <View style={{ borderRadius: 16, backgroundColor: c.surface2, paddingHorizontal: 14 }}>
          {ex.sets.map((st, i) => (
            <View key={i} style={{ minHeight: 46, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>{'Set ' + (i + 1)}</Text>
              {weighted ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{st.w + ' kg'}</Text>
                  <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 21, color: c.muted }}>x</Text>
                  <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{st.r + ' reps'}</Text>
                </View>
              ) : (
                <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{timed ? st.r + ' sec' : st.r + ' reps'}</Text>
              )}
            </View>
          ))}
        </View>
        {joined && ei > 0 ? <Text style={{ fontFamily: font.geist500, fontSize: 12.5, color: c.accent }}>Superset with the exercise above</Text> : null}
        <CardEdge radius={24} />
      </View>
    );
  };

  const renderEx = (ex: Exercise, ei: number) => {
    const closed = collapsed.includes(ex.id);
    const Ic = ex.type === 'Bodyweight' ? PersonStanding : ex.type === 'Timed' ? Timer : Dumbbell;
    const joined = linked.includes(ex.id);
    return (
      <View key={ex.id} onLayout={(e) => { exH.current[ex.id] = e.nativeEvent.layout.height; }} style={{ zIndex: exDrag?.id === ex.id ? 50 : menuFor === ex.id ? 20 : 0, ...(exDrag?.id === ex.id ? { transform: [{ translateY: exDrag.dy }, { scale: 1.02 }], opacity: 0.96 } : null) }}>
        {ei > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={joined ? 'Remove superset with the exercise above' : 'Join as a superset with the exercise above'}
            onPress={() => toggleLink(ex.id)}
            hitSlop={6}
            style={{ position: 'absolute', top: -22, alignSelf: 'center', width: 32, height: 32, borderRadius: 16, backgroundColor: joined ? c.btn : c.surface2, borderWidth: 3, borderColor: c.bg, alignItems: 'center', justifyContent: 'center', zIndex: 5 }}
          >
            <Link2 size={14} color={joined ? c.white : c.muted} />
          </Pressable>
        ) : null}
        <Card pad={0}>
          <View style={{ padding: 16, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              {exs.length > 1 ? <DragHandle label={'Drag ' + ex.name + ' to a new place in the day'} onStart={() => setExDrag({ id: ex.id, dy: 0 })} onMove={(dy) => setExDrag({ id: ex.id, dy })} onEnd={(dy) => endExDrag(ex.id, dy)} /> : null}
              <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center' }}>
                <Ic size={24} color={c.accent} />
              </View>
              <Pressable style={{ flex: 1 }} onPress={() => setCollapsed((x) => (x.includes(ex.id) ? x.filter((y) => y !== ex.id) : [...x, ex.id]))} accessibilityRole="button" accessibilityLabel={ex.name + ', ' + (closed ? 'expand' : 'collapse')}>
                <Text numberOfLines={2} style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{ex.name}</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{ex.muscles + ', ' + ex.type.toLowerCase()}</Text>
              </Pressable>
              {hasNativeMenu ? <NativeMenu items={exMenu(ex.id)}><MoreHorizontal size={20} color={c.muted} /></NativeMenu> : <Pressable accessibilityRole="button" accessibilityLabel={'Options for ' + ex.name} onLayout={(e) => { dotsY.current[ex.id] = e.nativeEvent.layout.y; }} onPress={() => setMenuFor(menuFor === ex.id ? null : ex.id)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                <MoreHorizontal size={20} color={c.muted} />
              </Pressable>}
            </View>
            {closed ? (
              <Txt variant="sub">{ex.sets.length} sets, {ex.type === 'Bodyweight' ? ex.sets[0]?.r + 'x, bodyweight' : ex.type === 'Timed' ? ex.sets[0]?.r + 's' : ex.sets[0]?.r + 'x, ' + ex.sets[0]?.w + ' kg'}</Txt>
            ) : (
              <SetEntry ex={ex} variant={variant} onSaving={onSaving} onChange={(sets) => setExs((arr) => arr.map((x) => (x.id === ex.id ? { ...x, sets } : x)))} />
            )}
          </View>
        </Card>
        {menuFor === ex.id ? <ContextMenu items={exMenu(ex.id)} morph={{ top: 16 + (dotsY.current[ex.id] ?? 4), right: 16, size: 44 }} onClose={() => setMenuFor(null)} /> : null}
      </View>
    );
  };

  const rid = () => Math.random().toString(36).slice(2, 6);
  const clearDay = (d: number) => {
    onSaving();
    if (diet) setMealDays((a) => a.map((x, i) => (i === d ? [] : x)));
    else {
      setExDays((a) => a.map((x, i) => (i === d * 2 || i === d * 2 + 1 ? [] : x)));
      setWarmDays((a) => a.map((x, i) => (i === d * 2 || i === d * 2 + 1 ? [] : x)));
      setCoolDays((a) => a.map((x, i) => (i === d * 2 || i === d * 2 + 1 ? [] : x)));
    }
    setDayFlags((f) => ({ ...f, [d]: undefined }));
  };
  const dayItems = (d: number): MenuItem[] => [
    { label: 'Copy from day', Icon: Copy, onPress: () => { setDayMenu(null); setCopyFromFor(d); } },
    diet
      ? { label: dayFlags[d] === 'cheat' ? 'Unmark cheat day' : 'Mark as cheat day', Icon: Cookie, onPress: () => { setDayMenu(null); setDayFlags((f) => ({ ...f, [d]: f[d] === 'cheat' ? undefined : 'cheat' })); showToast(dayFlags[d] === 'cheat' ? dn(d) + ' is a normal day again' : dn(d) + ' is a cheat day'); } }
      : { label: dayFlags[d] === 'rest' ? 'Unmark rest day' : 'Mark as rest day', Icon: Moon, onPress: () => { setDayMenu(null); if (dayFlags[d] === 'rest') { setDayFlags((f) => ({ ...f, [d]: undefined })); showToast(dn(d) + ' is a training day again'); } else { clearDay(d); setDayFlags((f) => ({ ...f, [d]: 'rest' })); showToast(dn(d) + ' is a rest day'); } } },
    { label: 'Delete day', Icon: Trash2, danger: true, dividerBefore: true, onPress: () => { setDayMenu(null); clearDay(d); showToast(dn(d) + ' cleared'); } },
  ];
  const copyDayFrom = (src: number) => {
    const to = copyFromFor;
    setCopyFromFor(null);
    if (to === null || to === src) return;
    onSaving();
    if (diet) setMealDays((a) => a.map((x, i) => (i === to ? a[src].map((m) => ({ ...m, id: 'm' + rid(), items: m.items.map((f) => ({ ...f, id: 'f' + rid() })) })) : x)));
    else {
      const cloneEx = (l: Exercise[]) => l.map((e) => ({ ...e, id: e.id + '-c' + rid(), sets: e.sets.map((q) => ({ ...q })) }));
      const cloneLt = (l: Light[]) => l.map((e) => ({ ...e, id: 'l' + rid() }));
      setExDays((a) => a.map((x, i) => (i === to * 2 ? cloneEx(a[src * 2]) : i === to * 2 + 1 ? cloneEx(a[src * 2 + 1]) : x)));
      setWarmDays((a) => a.map((x, i) => (i === to * 2 ? cloneLt(a[src * 2]) : i === to * 2 + 1 ? cloneLt(a[src * 2 + 1]) : x)));
      setCoolDays((a) => a.map((x, i) => (i === to * 2 ? cloneLt(a[src * 2]) : i === to * 2 + 1 ? cloneLt(a[src * 2 + 1]) : x)));
    }
    setDayFlags((f) => ({ ...f, [to]: undefined }));
    showToast(dn(to) + ' copied from ' + dn(src));
  };
  const patchMeal = (mealId: string, patch: Partial<Meal>) => setMeals((arr) => arr.map((x) => (x.id === mealId ? { ...x, ...patch } : x)));
  const TIMES = Array.from({ length: 38 }, (_, i) => { const mins = 5 * 60 + i * 30; const h = Math.floor(mins / 60); const m = mins % 60; return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + ' ' + (h < 12 ? 'AM' : 'PM'); });
  const mealOf = (id: string | null) => (id ? meals.find((x) => x.id === id) : undefined);
  const mealItems = (m: Meal): MenuItem[] => [
    { label: m.time ? 'Change time' : 'Set time', Icon: Clock, onPress: () => { setMealMenu(null); setTimeFor(m.id); } },
    { label: 'Rename', Icon: Pencil, onPress: () => { setMealMenu(null); setMealText(m.name); setRenameFor(m.id); } },
    { label: m.note ? 'Edit note' : 'Add a note', Icon: StickyNote, onPress: () => { setMealMenu(null); setMealText(m.note ?? ''); setNoteFor(m.id); } },
    { label: m.workout ? 'Edit workout tip' : 'Add a workout tip', Icon: Dumbbell, onPress: () => { setMealMenu(null); setMealText(m.workout ?? ''); setTipFor(m.id); } },
    { label: 'Copy to days', Icon: Copy, onPress: () => { setMealMenu(null); setCopyDays([]); setCopyFor(m.id); } },
    { label: 'Delete meal', Icon: Trash2, danger: true, dividerBefore: true, onPress: () => { setMealMenu(null); setMeals((arr) => arr.filter((x) => x.id !== m.id)); showToast(m.name + ' deleted'); } },
  ];
  const overMeal = (pointerY: number) => Object.entries(mealRects.current).find(([, r]) => pointerY >= r.y && pointerY <= r.y + r.h)?.[0] ?? null;
  const startDrag = (mealId: string, foodId: string, pageY: number) => {
    dragStartY.current = pageY;
    mealRects.current = {};
    Object.entries(mealRefs.current).forEach(([id, ref]) => ref?.measureInWindow((_x, y, _w, h) => { mealRects.current[id] = { y, h }; }));
    setFoodMenu(null);
    setMealMenu(null);
    setDrag({ mealId, foodId, dy: 0, over: null });
  };
  const moveDrag = (dy: number) => setDrag((d) => (d ? { ...d, dy, over: overMeal(dragStartY.current + dy) } : d));
  const endDrag = (dy: number) => {
    const d = drag;
    const to = overMeal(dragStartY.current + dy);
    setDrag(null);
    if (!d || !to || to === d.mealId) return;
    const src = meals.find((x) => x.id === d.mealId);
    const item = src?.items.find((i) => i.id === d.foodId);
    const dest = meals.find((x) => x.id === to);
    if (!item || !dest) return;
    setMeals((arr) => arr.map((x) => (x.id === d.mealId ? { ...x, items: x.items.filter((i) => i.id !== d.foodId) } : x.id === to ? { ...x, items: [...x.items, item] } : x)));
    showToast(item.name + ' moved to ' + dest.name);
  };
  // what the Edit food page saved for a food in this plan comes back when this page shows again
  useFocusEffect(React.useCallback(() => {
    const t = created.planFood; const e = created.planEdit;
    if (!t || !e) return;
    created.planFood = null; created.planEdit = null;
    setMeals((arr) => arr.map((x) => (x.id === t.mealId ? { ...x, items: x.items.map((i) => (i.id === t.foodId ? { ...i, ...e } : i)) } : x)));
    showToast('Food updated');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []));
  const patchFood = (mealId: string, foodId: string, patch: Partial<FoodItem>) => setMeals((arr) => arr.map((x) => (x.id === mealId ? { ...x, items: x.items.map((i) => (i.id === foodId ? { ...i, ...patch } : i)) } : x)));
  const foodStamp = () => 'f' + Math.random().toString(36).slice(2, 6);
  const deleteFood = (mealId: string, it: FoodItem) => { setMeals((arr) => arr.map((x) => (x.id === mealId ? { ...x, items: x.items.filter((i) => i.id !== it.id) } : x))); showToast(it.name + ' removed'); };
  const foodItems = (m: Meal, it: FoodItem): MenuItem[] => [
    {
      label: 'Edit food', Icon: Pencil, onPress: () => {
        const e = eff({ ...it, por: 1 });
        setFoodMenu(null);
        created.planFood = { mealId: m.id, foodId: it.id };
        router.push(('/food-new?plan=1&name=' + encodeURIComponent(it.name) + '&kcal=' + it.kcal + '&p=' + e.p + '&c=' + e.c + '&f=' + e.f + '&serving=' + encodeURIComponent(e.serving) + '&mark=' + e.mark) as never);
      },
    },
    { label: 'Duplicate', Icon: Copy, onPress: () => { setFoodMenu(null); setMeals((arr) => arr.map((x) => (x.id === m.id ? { ...x, items: x.items.flatMap((i) => (i.id === it.id ? [i, { ...i, id: foodStamp() }] : [i])) } : x))); showToast(it.name + ' duplicated'); } },
    { label: 'Replace food', Icon: Repeat, onPress: () => { setFoodMenu(null); openFoods(m.id, it.id); } },
    { label: 'Copy to meal', Icon: Copy, onPress: () => { setFoodMenu(null); setCopyFood({ mealId: m.id, foodId: it.id }); } },
    { label: 'Remove food', Icon: Trash2, danger: true, dividerBefore: true, onPress: () => { setFoodMenu(null); setMeals((arr) => arr.map((x) => (x.id === m.id ? { ...x, items: x.items.filter((i) => i.id !== it.id) } : x))); showToast(it.name + ' removed'); } },
  ];
  const copyMeal = () => {
    const m = mealOf(copyFor);
    if (!m || !copyDays.length) return;
    const stamp = () => Math.random().toString(36).slice(2, 6);
    onSaving();
    setMealDays((d) => d.map((x, i) => (copyDays.includes(i) ? [...x, { ...m, id: 'm' + stamp(), items: m.items.map((f) => ({ ...f, id: 'f' + stamp() })) }] : x)));
    showToast(m.name + ' copied to ' + copyDays.map((i) => dn(i)).join(', '));
    setCopyFor(null);
  };
  const setPor = (mealId: string, foodId: string, por: number) => setMeals((arr) => arr.map((x) => (x.id === mealId ? { ...x, items: x.items.map((i) => (i.id === foodId ? { ...i, por } : i)) } : x)));
  // a meal: its name and time, calories, how they split, then every food with its own macros and servings
  const renderMeal = (m: Meal) => {
    const tot = sumOf(m.items);
    const Ic = MEAL_ICON[m.name] ?? Apple;
    const markCol = (k: string) => (k === 'non' ? '#E5484D' : k === 'egg' ? '#E5A93D' : '#1FB67A');
    return (
      <View key={m.id} ref={(r) => { mealRefs.current[m.id] = r; }} style={{ zIndex: drag?.mealId === m.id ? 40 : mealMenu === m.id || (foodMenu ?? '').startsWith(m.id + ':') ? 20 : 0 }}>
      <View style={{ borderRadius: 24, backgroundColor: c.card }}>
        <View style={{ padding: 16, gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center' }}>
              <Ic size={22} color={c.good} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{m.name}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={m.time ? 'Time ' + m.time + ', change' : 'Set a time for ' + m.name} onPress={() => setTimeFor(m.id)} hitSlop={6}>
                <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: m.time ? c.muted : c.accent }}>{(m.time ? m.time : 'Set time') + ', ' + m.items.length + (m.items.length === 1 ? ' food' : ' foods')}</Text>
              </Pressable>
            </View>
            <Text style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 24, color: c.ink }}>{tot.k}<Text style={{ fontFamily: font.geist400, fontSize: 13, color: c.muted }}> kcal</Text></Text>
            {hasNativeMenu ? <NativeMenu items={mealItems(m)} width={36} height={36}><MoreHorizontal size={20} color={c.muted} /></NativeMenu> : <Pressable accessibilityRole="button" accessibilityLabel={'Options for ' + m.name} accessibilityState={{ expanded: mealMenu === m.id }} onLayout={(e) => { dotsY.current[m.id] = e.nativeEvent.layout.y; }} onPress={() => setMealMenu(mealMenu === m.id ? null : m.id)} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
              <MoreHorizontal size={20} color={c.muted} />
            </Pressable>}
          </View>
          {m.note ? (
            <Pressable accessibilityRole="button" accessibilityLabel={'Note: ' + m.note + '. Edit'} onPress={() => { setMealText(m.note ?? ''); setNoteFor(m.id); }} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 14, backgroundColor: c.surface2, padding: 12 }}>
              <StickyNote size={15} color={c.muted} />
              <Text style={{ flex: 1, fontFamily: font.geist400, fontSize: 13.5, lineHeight: 20, color: c.ink }}>{m.note}</Text>
            </Pressable>
          ) : null}
          {m.workout ? (
            <Pressable accessibilityRole="button" accessibilityLabel={'Workout tip: ' + m.workout + '. Edit'} onPress={() => { setMealText(m.workout ?? ''); setTipFor(m.id); }} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 14, backgroundColor: c.accentFill, padding: 12 }}>
              <Dumbbell size={15} color={c.accent} />
              <Text style={{ flex: 1, fontFamily: font.geist400, fontSize: 13.5, lineHeight: 20, color: c.ink }}>{m.workout}</Text>
            </Pressable>
          ) : null}
          <View style={{ gap: 8 }}>
            <MacroSplit p={tot.p} c={tot.c} f={tot.f} />
            <MacroText p={tot.p} c={tot.c} f={tot.f} size={13} />
          </View>
          <View style={{ gap: 8 }}>
            {m.items.map((f2) => {
              const e = eff(f2);
              return (
                <RAnimated.View key={f2.id} exiting={SlideOutLeft.duration(240)} layout={LinearTransition.duration(240)} style={{ zIndex: foodMenu === m.id + ':' + f2.id ? 20 : 0, ...(drag?.foodId === f2.id ? { zIndex: 50, transform: [{ translateY: drag.dy }], shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 18, shadowOffset: { width: 0, height: 10 } } : null) }}>
                <ReanimatedSwipeable friction={1} rightThreshold={36} containerStyle={{ marginHorizontal: -16, paddingHorizontal: 16, overflow: 'hidden' }} onSwipeableClose={() => { fullSwipe.on = false; }} onSwipeableWillOpen={() => { if (fullSwipe.on) { fullSwipe.on = false; deleteFood(m.id, f2); } }} renderRightActions={(_p, t, sw) => (
                  <SwipeActions translation={t} name={f2.name} onReplace={() => { sw.close(); haptic.pick(); openFoods(m.id, f2.id); }} onDelete={() => { sw.close(); haptic.warn(); deleteFood(m.id, f2); }} />
                )}>
                <Pressable onLongPress={() => { haptic.open(); router.push(('/food-detail?name=' + encodeURIComponent(f2.name) + '&kcal=' + f2.kcal + '&por=' + e.por) as never); }} delayLongPress={350} accessibilityHint="Hold for details" style={{ borderRadius: 16, backgroundColor: c.surface2, padding: 12, gap: 10, ...(drag?.foodId === f2.id ? { borderWidth: 1, borderColor: c.accent } : null) }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <DragHandle onStart={(y) => startDrag(m.id, f2.id, y)} onMove={moveDrag} onEnd={endDrag} />
                    <View style={{ width: 14, height: 14, borderRadius: 3, borderWidth: 1.5, borderColor: markCol(e.mark), alignItems: 'center', justifyContent: 'center' }}>
                      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: markCol(e.mark) }} />
                    </View>
                    <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{f2.name}</Text>
                    {hasNativeMenu ? <NativeMenu items={foodItems(m, f2)} width={32} height={32}><MoreHorizontal size={18} color={c.muted} /></NativeMenu> : <Pressable accessibilityRole="button" accessibilityLabel={'Options for ' + f2.name} accessibilityState={{ expanded: foodMenu === m.id + ':' + f2.id }} onPress={() => setFoodMenu(foodMenu === m.id + ':' + f2.id ? null : m.id + ':' + f2.id)} hitSlop={8} style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}>
                      <MoreHorizontal size={18} color={c.muted} />
                    </Pressable>}
                  </View>
                  <MacroText p={e.p} c={e.c} f={e.f} size={12.5} plain />
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', height: 36, borderRadius: 18, backgroundColor: c.surface3 }}>
                      <Pressable accessibilityRole="button" accessibilityLabel={'Less of ' + f2.name} disabled={e.por <= 0.5} onPress={() => { haptic.pick(); setPor(m.id, f2.id, Math.max(0.5, e.por - 0.5)); }} hitSlop={4} style={{ width: 40, height: 36, alignItems: 'center', justifyContent: 'center', opacity: e.por <= 0.5 ? 0.35 : 1 }}>
                        <Minus size={16} color={c.ink} />
                      </Pressable>
                      <Text style={{ minWidth: 76, textAlign: 'center', fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.ink }}>{(e.por === 1 ? '' : e.por + ' x ') + e.serving}</Text>
                      <Pressable accessibilityRole="button" accessibilityLabel={'More of ' + f2.name} disabled={e.por >= 6} onPress={() => { haptic.pick(); setPor(m.id, f2.id, Math.min(6, e.por + 0.5)); }} hitSlop={4} style={{ width: 40, height: 36, alignItems: 'center', justifyContent: 'center', opacity: e.por >= 6 ? 0.35 : 1 }}>
                        <Plus size={16} color={c.ink} />
                      </Pressable>
                    </View>
                    <View style={{ flex: 1 }} />
                    <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{e.k}<Text style={{ fontFamily: font.geist400, fontSize: 12, color: c.muted }}> kcal</Text></Text>
                  </View>
                </Pressable>
                </ReanimatedSwipeable>
                {foodMenu === m.id + ':' + f2.id ? <ContextMenu items={foodItems(m, f2)} morph={{ top: 0, right: 0, size: 32 }} onClose={() => setFoodMenu(null)} /> : null}
                </RAnimated.View>
              );
            })}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={'Add food to ' + m.name} onPress={() => openFoods(m.id)} style={{ height: 44, borderRadius: 22, backgroundColor: c.surface2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Plus size={16} color={c.ink} />
            <Text style={{ fontFamily: font.geist600, fontSize: 14, color: c.ink }}>Add food</Text>
          </Pressable>
        </View>
      <CardEdge radius={24} />
      {drag && drag.over === m.id && drag.mealId !== m.id ? <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 24, borderWidth: 2, borderColor: c.accent, backgroundColor: 'rgba(47,107,234,0.08)' }} /> : null}
      </View>
      {mealMenu === m.id ? <ContextMenu items={mealItems(m)} morph={{ top: 16 + (dotsY.current[m.id] ?? 6), right: 16, size: 36 }} onClose={() => setMealMenu(null)} /> : null}
      </View>
    );
  };

  // The same meal to read only: its name, time and calories, how they split, and every food with its serving and calories.
  const renderMealView = (m: Meal) => {
    const tot = sumOf(m.items);
    const Ic = MEAL_ICON[m.name] ?? Apple;
    const markCol = (k: string) => (k === 'non' ? '#E5484D' : k === 'egg' ? '#E5A93D' : '#1FB67A');
    return (
      <View key={m.id} accessible accessibilityLabel={m.name + ', ' + tot.k + ' kcal, ' + m.items.length + ' foods'} style={{ borderRadius: 24, backgroundColor: c.card, overflow: 'hidden', padding: 16, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center' }}>
            <Ic size={22} color={c.good} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{m.name}</Text>
            <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{(m.time ? m.time + ', ' : '') + m.items.length + (m.items.length === 1 ? ' food' : ' foods')}</Text>
          </View>
          <Text style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 24, color: c.ink }}>{tot.k}<Text style={{ fontFamily: font.geist400, fontSize: 13, color: c.muted }}> kcal</Text></Text>
        </View>
        {m.note ? (
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 14, backgroundColor: c.surface2, padding: 12 }}>
            <StickyNote size={15} color={c.muted} />
            <Text style={{ flex: 1, fontFamily: font.geist400, fontSize: 13.5, lineHeight: 20, color: c.ink }}>{m.note}</Text>
          </View>
        ) : null}
        {m.workout ? (
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8, borderRadius: 14, backgroundColor: c.accentFill, padding: 12 }}>
            <Dumbbell size={15} color={c.accent} />
            <Text style={{ flex: 1, fontFamily: font.geist400, fontSize: 13.5, lineHeight: 20, color: c.ink }}>{m.workout}</Text>
          </View>
        ) : null}
        <View style={{ gap: 8 }}>
          <MacroSplit p={tot.p} c={tot.c} f={tot.f} />
          <MacroText p={tot.p} c={tot.c} f={tot.f} size={13} />
        </View>
        {m.items.length ? (
          <View style={{ borderRadius: 16, backgroundColor: c.surface2, paddingHorizontal: 14 }}>
            {m.items.map((f2, i) => {
              const e = eff(f2);
              return (
                <View key={f2.id} style={{ minHeight: 56, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
                  <View style={{ width: 14, height: 14, borderRadius: 3, borderWidth: 1.5, borderColor: markCol(e.mark), alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: markCol(e.mark) }} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{f2.name}</Text>
                    <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>{(e.por === 1 ? '' : e.por + ' x ') + e.serving}</Text>
                  </View>
                  <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{e.k}<Text style={{ fontFamily: font.geist400, fontSize: 12, color: c.muted }}> kcal</Text></Text>
                </View>
              );
            })}
          </View>
        ) : null}
        <CardEdge radius={24} />
      </View>
    );
  };

  const addBar = (label: string, onPress: () => void) => (
    <Pressable key="add" accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ height: 52, borderRadius: 26, backgroundColor: c.surface2, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      <Plus size={18} color={c.ink} />
      <Text style={{ fontFamily: font.geist600, fontSize: 15, color: c.ink }}>{label}</Text>
    </Pressable>
  );

  const lockedView = diet ? (
    meals.length ? (
      meals.map((m) => (
        <Card key={m.id} pad={16}>
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 25, color: c.ink }}>{m.name}</Text>
              <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.accent }}>{m.items.reduce((a, f2) => a + f2.kcal, 0)} kcal</Text>
            </View>
            {m.items.map((f2) => (
              <View key={f2.id} style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: c.line }}>
                <Text numberOfLines={1} style={{ flex: 1, fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.ink }}>{f2.name}</Text>
                <Text style={{ width: 44, textAlign: 'right', fontFamily: font.geist500, fontSize: 14, color: c.muted }}>{f2.kcal}</Text>
              </View>
            ))}
          </View>
        </Card>
      ))
    ) : (
      <Card pad={20}><Text style={{ textAlign: 'center', fontFamily: font.geist500, fontSize: 15, color: c.muted }}>Nothing planned on {dn(day)}</Text></Card>
    )
  ) : showEx.length ? (
    showEx.map((ex, ei) => (
      <Card key={ex.id} pad={16}>
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 13, color: c.accent }}>{ei + 1}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{ex.name}</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{ex.muscles}</Text>
            </View>
          </View>
          {ex.sets.map((x, si) => (
            <View key={si} style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: c.line }}>
              <Text style={{ width: 52, fontFamily: font.geist500, fontSize: 14, color: c.muted }}>Set {si + 1}</Text>
              <Text style={{ flex: 1, fontFamily: font.geist600, fontSize: 15, color: c.ink }}>
                {ex.type === 'Weighted' ? x.w + ' kg, ' + x.r + ' reps' : ex.type === 'Timed' ? x.r + ' s' : x.r + ' reps'}
              </Text>
            </View>
          ))}
        </View>
      </Card>
    ))
  ) : (
    <Card pad={20}><Text style={{ textAlign: 'center', fontFamily: font.geist500, fontSize: 15, color: c.muted }}>{dn(day)} is a rest day</Text></Card>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Glow k="editor" />
      <ScrollView keyboardShouldPersistTaps="handled" scrollEnabled={!drag && !exDrag} automaticallyAdjustKeyboardInsets showsVerticalScrollIndicator={false} scrollEventThrottle={32} onScroll={(e) => setCompact(e.nativeEvent.contentOffset.y > 24)} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 8 + 56 + 112 + (memberMode && !cyc ? 40 : 26) + (diet ? 16 : 0) + (showTabs ? 52 : 0), paddingHorizontal: 16, paddingBottom: 150, gap: 12, ...(drag ? ({ userSelect: 'none' } as object) : null) }}>
        {repeats ? (
          <Card pad={16}>
            <View style={{ gap: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Repeat size={18} color={c.accent} />
                <Text style={{ flex: 1, fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{U} {week} repeats {u} 1</Text>
              </View>
              {!diet ? (
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  <View style={{ height: 28, borderRadius: 14, paddingHorizontal: 12, backgroundColor: c.goodFill, justifyContent: 'center' }}><Text style={{ fontFamily: font.geist600, fontSize: 12.5, color: c.good }}>+{addKg} kg</Text></View>
                  <View style={{ height: 28, borderRadius: 14, paddingHorizontal: 12, backgroundColor: c.goodFill, justifyContent: 'center' }}><Text style={{ fontFamily: font.geist600, fontSize: 12.5, color: c.good }}>+{addReps} reps</Text></View>
                </View>
              ) : (
                <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{'The same meals as ' + u + ' 1. A change here applies to this day only.'}</Text>
              )}
              {!diet ? <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{'A change here applies to this day only.'}</Text> : null}
            </View>
          </Card>
        ) : null}


        {dayFlags[day] ? (
          <StateCard minHeight={420} Icon={dayFlags[day] === 'rest' ? Moon : Cookie} tone={dayFlags[day] === 'rest' ? 'blue' : 'amber'} title={dayFlags[day] === 'rest' ? 'Rest day' : 'Cheat day'} body={dayFlags[day] === 'rest' ? 'Recovery is part of the plan. No workout is planned, and a walk or a stretch still counts toward the week.' : 'A break from the strict plan. The member can eat what they like today, and the meals here are only a guide.'} action={{ label: dayFlags[day] === 'rest' ? 'Unmark rest day' : 'Unmark cheat day', onPress: () => setDayFlags((fl) => ({ ...fl, [day]: undefined })) }} />
        ) : (
        <>
        {diet ? <DaySummary day={dayTotals} kcalTarget={kcalTarget} preset={macroPreset} onKcal={setKcalTarget} onPreset={setMacroPreset} readOnly={locked || viewing} /> : null}



        {viewing && !locked && (diet ? meals.length === 0 : exs.length === 0) ? (
          <Card pad={20}>
            <View style={{ gap: 8, alignItems: 'center' }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{diet ? 'Nothing planned on ' + dn(day) : sess === 1 ? 'No second workout on ' + dn(day) : dn(day) + ' is a rest day'}</Text>
              <Txt variant="sub" style={{ textAlign: 'center' }}>{diet ? 'Tap Edit at the top to plan the meals.' : 'Use the Add exercise button, or Edit at the top, to plan it.'}</Txt>
            </View>
          </Card>
        ) : null}

        {!viewing && !locked && !diet && exs.length === 0 ? renderLight('warm') : null}
        {!viewing && !locked && !diet && exs.length === 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4, marginTop: 6 }}>
            <Dumbbell size={15} color={c.accent} />
            <Text style={{ fontFamily: font.geist600, fontSize: 12, lineHeight: 16, letterSpacing: 1.4, color: c.muted }}>MAIN WORKOUT</Text>
          </View>
        ) : null}
        {!viewing && !locked && !diet && exs.length === 0 ? (
          <Card pad={20}>
            <View style={{ gap: 12, alignItems: 'center' }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{diet ? 'No meals on ' + dn(day) : sess === 1 ? 'No second workout yet on ' + dn(day) : 'No exercises yet on ' + dn(day)}</Text>
              <Txt variant="sub" style={{ textAlign: 'center' }}>{diet ? 'Add the meals for this day by hand, or copy another day.' : sess === 1 ? 'Add the exercises for the second workout of the day.' : 'Add the main exercises by hand, or copy another day. Leave it empty to keep a rest day.'}</Txt>
              <View style={{ alignSelf: 'stretch', gap: 8 }}>
                <Button label={diet ? 'Add a meal' : 'Add exercises'} height={52} icon={<Plus size={18} color="#fff" />} onPress={diet ? () => askMeal() : addExercises} />
          <Button label="Copy from another day" kind="dark" height={52} icon={<Copy size={18} color={c.ink} />} onPress={copyFrom} />
              </View>
            </View>
          </Card>
        ) : null}
        {!viewing && !locked && !diet && exs.length === 0 ? renderLight('cool') : null}

        {!viewing && !locked && diet && meals.length === 0 ? (
          <View style={{ gap: 12 }}>
            {['Breakfast', 'Lunch', 'Dinner'].map((name) => {
              const Ic = MEAL_ICON[name] ?? Apple;
              return (
                <View key={name} style={{ borderRadius: 24, backgroundColor: c.card, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center' }}>
                    <Ic size={22} color={c.good} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{name}</Text>
                    <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>No foods yet</Text>
                  </View>
                  <Pressable accessibilityRole="button" accessibilityLabel={'Add foods to ' + name} onPress={() => seedMeals(name)} style={{ height: 40, borderRadius: 20, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.surface2 }}>
                    <Plus size={16} color={c.ink} />
                    <Text style={{ fontFamily: font.geist600, fontSize: 14, color: c.ink }}>Add foods</Text>
                  </Pressable>
                  <CardEdge radius={24} />
                </View>
              );
            })}
            {addBar('Add meal', () => askMeal())}
          </View>
        ) : null}

        {!diet && exs.length ? (
          <View accessible accessibilityLabel={'About ' + dayMin + ' minutes and ' + dayBurn + ' kilocalories on ' + dn(day)} style={{ marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {[{ Icon: Hourglass, tone: c.accent, tint: 'rgba(47,107,234,0.16)', glow: 'rgba(47,107,234,0.20)', v: String(dayMin), unit: 'min', label: hasSecond ? 'Time, both workouts' : 'Total time' }, { Icon: Flame, tone: '#FF9A4D', tint: 'rgba(255,154,77,0.16)', glow: 'rgba(255,154,77,0.20)', v: dayBurn.toLocaleString('en-IN'), unit: 'kcal', label: hasSecond ? 'Burned, both workouts' : 'Calories burned' }].map((x) => (
                <View key={x.label} style={{ flex: 1, borderRadius: 24, backgroundColor: c.card, paddingVertical: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10, overflow: 'hidden' }}>
                  <LinearGradient pointerEvents="none" colors={[x.glow, 'rgba(0,0,0,0)']} start={{ x: 1, y: 0 }} end={{ x: 0.35, y: 0.9 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
                  <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: x.tint, alignItems: 'center', justifyContent: 'center' }}><x.Icon size={18} color={x.tone} /></View>
                  <View style={{ flex: 1 }}><Text style={{ fontFamily: font.geist500, fontSize: 20, lineHeight: 26, letterSpacing: -0.4, color: c.ink }}>{x.v}<Text style={{ fontFamily: font.geist400, fontSize: 14, color: c.muted }}>{' ' + x.unit}</Text></Text>
                  <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 17, color: c.muted }}>{x.label}</Text></View>
                  <CardEdge radius={24} />
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {!diet && exs.length ? renderLight('warm') : null}

        {!diet && exs.length ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4, marginTop: 6 }}>
            <Dumbbell size={15} color={c.accent} />
            <Text style={{ fontFamily: font.geist600, fontSize: 12, lineHeight: 16, letterSpacing: 1.4, color: c.muted }}>MAIN WORKOUT</Text>
          </View>
        ) : null}

        {locked
          ? lockedView
          : !diet && viewing
          ? groupEx(renderView)
          : diet && viewing
          ? meals.map(renderMealView)
          : !diet
          ? [menuFor ? <Pressable key="menu-scrim" accessibilityLabel="Close menu" onPress={() => setMenuFor(null)} style={{ position: 'absolute', top: -3000, bottom: -3000, left: -16, right: -16, zIndex: 10 }} /> : null, ...groupEx(renderEx), exs.length ? addBar('Add exercise', addExercises) : null]
          : [mealMenu || foodMenu ? <Pressable key="meal-scrim" accessibilityLabel="Close menu" onPress={() => { setMealMenu(null); setFoodMenu(null); }} style={{ position: 'absolute', top: -3000, bottom: -3000, left: -16, right: -16, zIndex: 10 }} /> : null, ...meals.map(renderMeal), meals.length ? addBar('Add meal', () => askMeal()) : null]}

        {!diet && exs.length ? renderLight('cool') : null}

        {viewing ? null : <Card pad={16}>
          <Pressable onPress={() => setRpOpen((o) => !o)} accessibilityRole="button" accessibilityLabel="Repeat and progression" accessibilityState={{ expanded: rpOpen }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
              <Repeat size={18} color={c.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>Repeat and progression</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>
                {diet ? 'Repeats for ' + rp.weeks + ' ' + u + 's. Same meals every ' + u + '.' : 'Repeats for ' + rp.weeks + ' ' + u + 's. Adds ' + rp.kg + ' kg and ' + rp.reps + (rp.reps === 1 ? ' rep' : ' reps') + (rp.every === 1 ? ' each ' + u + '.' : ' every ' + rp.every + ' ' + u + 's.')}
              </Text>
            </View>
            <ChevronRight size={18} color={c.muted} style={{ transform: [{ rotate: rpOpen ? '90deg' : '0deg' }] }} />
          </Pressable>
          {rpOpen ? (
            <View style={{ marginTop: 8, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 4 }}>
              <StepRow label={'Repeat ' + u + ' 1 for'} value={rp.weeks + ' ' + u + (rp.weeks === 1 ? '' : 's')} minusOff={rp.weeks <= 1} plusOff={rp.weeks >= 52} onMinus={() => setRp((r) => ({ ...r, weeks: r.weeks - 1 }))} onPlus={() => setRp((r) => ({ ...r, weeks: r.weeks + 1 }))} />
              {!diet ? (
                <>
                  <StepRow label="Add weight" value={rp.kg + ' kg'} minusOff={rp.kg <= 0} plusOff={rp.kg >= 10} onMinus={() => setRp((r) => ({ ...r, kg: Math.max(0, r.kg - 2.5) }))} onPlus={() => setRp((r) => ({ ...r, kg: Math.min(10, r.kg + 2.5) }))} />
                  <StepRow label="Add reps" value={String(rp.reps)} minusOff={rp.reps <= 0} plusOff={rp.reps >= 5} onMinus={() => setRp((r) => ({ ...r, reps: r.reps - 1 }))} onPlus={() => setRp((r) => ({ ...r, reps: r.reps + 1 }))} />
                  <StepRow label="Every" value={rp.every + ' ' + u + (rp.every === 1 ? '' : 's')} minusOff={rp.every <= 1} plusOff={rp.every >= 8} onMinus={() => setRp((r) => ({ ...r, every: r.every - 1 }))} onPlus={() => setRp((r) => ({ ...r, every: r.every + 1 }))} />
                </>
              ) : null}
            </View>
          ) : null}
        </Card>}
        </>
        )}
      </ScrollView>

      {memberMode && !cyc ? <PlanDateSheet visible={dateOpen} onClose={() => setDateOpen(false)} start={new Date(2026, 10, 16)} days={weeks * N} selected={(week - 1) * N + day} onPick={(n) => { setDayMenu(null); setWeek(Math.floor(n / N) + 1); setDay(n % N); setSess(0); }} /> : null}

      {/* The day strip stays under the header and scrolls sideways through every day of the plan. It sits above the header blur. */}
      <View style={{ position: 'absolute', top: Math.max(ins.top, 0) + 8 + 56, left: 0, right: 0, zIndex: 25, paddingBottom: 8 }}>
        {compact ? null : (
        <View style={{ paddingHorizontal: 16, height: memberMode && !cyc ? 56 : 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          {memberMode && !cyc ? (() => {
            const at = (n: number) => new Date(2026, 10, 16 + n);
            const fmtD = (d: Date) => d.getDate() + ' ' + d.toLocaleString('en', { month: 'short' });
            const range = fmtD(at((week - 1) * N)) + ' to ' + fmtD(at((week - 1) * N + N - 1));
            return (
              <Pressable accessibilityRole="button" accessibilityLabel={range + ', choose a date'} onPress={() => setDateOpen(true)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: c.ink }}>{range}</Text>
                <ChevronDown size={18} color={c.muted} />
              </Pressable>
            );
          })() : <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{U} {week} of {weeks}</Text>}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={'Previous ' + u} disabled={week <= 1} onPress={() => setWeek((w) => w - 1)} hitSlop={6} style={{ width: memberMode && !cyc ? 44 : 34, height: memberMode && !cyc ? 44 : 34, borderRadius: 22, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', opacity: week <= 1 ? 0.4 : 1 }}>
              <ChevronLeft size={20} color={c.ink} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={'Next ' + u} disabled={week >= weeks} onPress={() => setWeek((w) => w + 1)} hitSlop={6} style={{ width: memberMode && !cyc ? 44 : 34, height: memberMode && !cyc ? 44 : 34, borderRadius: 22, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center', opacity: week >= weeks ? 0.4 : 1 }}>
              <ChevronRight size={20} color={c.ink} />
            </Pressable>
          </View>
        </View>
        )}
        <ScrollView ref={stripRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 6 }}>
          {(() => {
            const chip = (n: number) => {
            const d = n % N;
            const w = Math.floor(n / N) + 1;
            const on = w === week && d === day;
            const date = WEEK_START + n;
            const shown = date > 30 ? ((date - 31) % 31) + 1 : date;
            const planned = hasDay(w, d);
            // a diet day shows its calories under the date
            const dayK = diet ? sumOf(mealFor(w, d).flatMap((m) => m.items)).k : 0;
            return (
              <Pressable
                key={n}
                onPress={() => { setDayMenu(null); setDay(d); setSess(0); setWeek(w); }}
                onLongPress={() => { setDay(d); setSess(0); setWeek(w); setDayMenu(d); }}
                delayLongPress={380}
                accessibilityRole="button"
                accessibilityHint="Press and hold for more options"
                accessibilityLabel={(memberMode ? DAY[d] + ' ' + shown : 'Day ' + (n + 1)) + ', ' + u + ' ' + w + (flagOf(w, d) === 'rest' ? ', rest day' : flagOf(w, d) === 'cheat' ? ', cheat day' : planned ? (diet && dayK < kcalTarget ? ', planned, under the calorie target' : ', planned') : ', rest')}
                accessibilityState={{ selected: on }}
                style={{ width: memberMode && !cyc ? 54 : 52, height: (memberMode && !cyc ? (compact ? 56 : 72) : compact ? 52 : 60) + (diet ? (compact ? 12 : 16) : 0), borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: memberMode && !cyc ? 4 : compact ? 0 : 2, backgroundColor: on ? c.ink : memberMode && !cyc ? c.surface2 : c.card, borderWidth: on ? 0 : 1, borderColor: c.line }}
              >
                <Text style={{ fontFamily: font.geist500, fontSize: 11.5, lineHeight: 15, color: on ? c.dark : c.muted }}>{memberMode ? DAY[d] : 'Day'}</Text>
                <Text style={{ fontFamily: font.geist600, fontSize: compact ? 18 : 19, lineHeight: compact ? 22 : 24, color: on ? c.dark : c.ink }}>{memberMode ? shown : n + 1}</Text>
                {diet ? <Text style={{ fontFamily: font.geist500, fontSize: 10.5, lineHeight: 14, color: on ? c.dark : planned ? c.ink : c.muted }}>{dayK.toLocaleString('en-IN')}</Text> : null}
                {flagOf(w, d) === 'rest' ? <Moon size={11} color={on ? c.dark : c.muted} /> : flagOf(w, d) === 'cheat' ? <Cookie size={11} color={on ? c.dark : c.amber} /> : <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: planned ? (diet && dayK < kcalTarget ? c.amber : on ? c.btn : c.good) : 'transparent' }} />}
              </Pressable>
            );
            };
            // the month sits between its days as a narrow pill with the name written upwards, as on the Activity pages
            const monthOf = (n: number) => (WEEK_START + n > 61 ? 'JAN' : WEEK_START + n > 30 ? 'DEC' : 'NOV');
            const mh = (compact ? 56 : 72) + (diet ? (compact ? 12 : 16) : 0); // as tall as a day, with the calories line of a diet day
            const monthPill = (n: number) => (n === 0 || monthOf(n) !== monthOf(n - 1) ? (
              <View key={'m' + n} accessible accessibilityLabel={monthOf(n) === 'JAN' ? 'January' : monthOf(n) === 'DEC' ? 'December' : 'November'} style={{ width: 44, height: mh, marginHorizontal: 6, borderRadius: 18, backgroundColor: c.surface3, overflow: 'hidden' }}>
                <View style={{ position: 'absolute', left: (44 - 72) / 2, top: (mh - 44) / 2, width: 72, height: 44, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-90deg' }] }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, letterSpacing: 1.2, color: c.ink }}>{monthOf(n)}</Text>
                </View>
              </View>
            ) : null);
            if (!cyc) return Array.from({ length: weeks * N }, (_, n) => (memberMode ? <React.Fragment key={n}>{monthPill(n)}{chip(n)}</React.Fragment> : chip(n)));
            const h = compact ? 52 : 60;
            return Array.from({ length: weeks }, (_, cy) => {
              const cur = cy + 1 === week;
              const ink = cur ? c.dark : c.muted;
              return (
                <React.Fragment key={'cycle' + cy}>
                  {/* the cycle's own pill: the cycle icon with its number inside. Tap it to go to the start of that cycle. */}
                  <Pressable accessibilityRole="button" accessibilityLabel={'Cycle ' + (cy + 1) + ' of ' + weeks} accessibilityHint="Goes to the first day of this cycle" accessibilityState={{ selected: cur }} onPress={() => { setDayMenu(null); setWeek(cy + 1); setDay(0); setSess(0); }} style={{ width: PILL_W, height: h, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: cur ? c.ink : c.surface3 }}>
                    <View style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}>
                      <RefreshCw size={28} color={ink} strokeWidth={1.6} />
                      <Text style={{ position: 'absolute', fontFamily: font.geist600, fontSize: 12, lineHeight: 16, color: cur ? c.dark : c.ink }}>{String(cy + 1)}</Text>
                    </View>
                  </Pressable>
                  {Array.from({ length: N }, (_, d) => chip(cy * N + d))}
                  {progAfter(cy) ? (
                    <View accessible accessibilityLabel={'Progression after cycle ' + (cy + 1) + ': adds ' + (rp.kg ? rp.kg + ' kilograms' : '') + (rp.kg && rp.reps ? ' and ' : '') + (rp.reps ? rp.reps + (rp.reps === 1 ? ' rep' : ' reps') : '')} style={{ width: PROG_W, height: h, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', borderColor: c.accent, alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                      <ArrowUp size={15} color={c.accent} />
                      {rp.kg ? <Text style={{ fontFamily: font.geist600, fontSize: 11, lineHeight: 14, color: c.accent }}>{'+' + rp.kg + ' kg'}</Text> : null}
                      {rp.reps ? <Text style={{ fontFamily: font.geist500, fontSize: 11, lineHeight: 14, color: c.muted }}>{'+' + rp.reps + (rp.reps === 1 ? ' rep' : ' reps')}</Text> : null}
                    </View>
                  ) : null}
                </React.Fragment>
              );
            });
          })()}
        </ScrollView>
        {dayMenu !== null ? <ContextMenu items={dayItems(dayMenu)} style={{ left: 16, top: compact ? 66 : 112 + (memberMode && !cyc ? 40 : 26) }} /> : null}
        {showTabs ? (
          <View style={{ paddingHorizontal: 16, marginTop: 16, height: 40, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {[0, 1].filter((k) => k === 0 || hasSecond || sess === 1).map((k) => {
              const on = sess === k;
              const canRemove = k === 1 && on && !locked && !viewing; // the cross sits inside the second workout's chip
              return (
                <View key={k} style={{ height: 40, borderRadius: 20, flexDirection: 'row', alignItems: 'center', overflow: 'hidden', backgroundColor: on ? c.white : 'transparent' }}>
                  {on ? null : <LiquidSurface radius={20} dark={0.2} />}
                  <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={'Workout ' + (k + 1) + ' of ' + dn(day)} onPress={() => setSess(k)} style={{ height: 40, paddingLeft: 16, paddingRight: canRemove ? 4 : 16, justifyContent: 'center' }}>
                    <Text style={{ zIndex: 1, fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{'Workout ' + (k + 1)}</Text>
                  </Pressable>
                  {canRemove ? (
                    <Pressable accessibilityRole="button" accessibilityLabel="Remove the second workout" onPress={removeSecond} hitSlop={6} style={{ width: 32, height: 32, borderRadius: 16, marginRight: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(11,12,15,0.08)' }}>
                      <X size={15} color={c.dark} strokeWidth={2.5} />
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
            {!hasSecond && sess === 0 && !locked && !viewing ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Add a second workout to this day" onPress={() => setSess(1)} style={{ height: 40, borderRadius: 20, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6, overflow: 'hidden' }}>
                <LiquidSurface radius={20} dark={0.2} />
                <View style={{ zIndex: 1 }}><Plus size={15} color={c.accent} /></View>
                <Text style={{ zIndex: 1, fontFamily: font.geist600, fontSize: 14, color: c.accent }}>Second workout</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>
      {dayMenu !== null ? <Pressable accessibilityLabel="Close menu" onPress={() => setDayMenu(null)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 24 }} /> : null}
      <PageHeader backText={fromView && editing ? 'Cancel' : undefined} backGhost title={planName.trim() || (plan ? plan.name : diet ? 'New diet plan' : 'New workout plan')} sub={compact ? U + ' ' + week + ' of ' + weeks : memberMode ? 'For ' + memberById(memberParam as string).name + (saving ? ', saving' : '') : planName.trim() ? planGoal + (diet ? '' : ', ' + planLevel.toLowerCase()) + (saving ? ', saving' : '') : saving ? 'Saving' : 'Saved'} extra={(compact ? 52 + 8 : 40 + 60 + 8) + (diet ? (compact ? 12 : 16) : 0) + (showTabs ? 50 : 0)} onBack={fromView && editing ? () => (changed ? openLeave() : setEditing(false)) : () => goBack(memberMode ? '/member/' + memberParam : '/plans')} right={memberMode && viewing ? <GlassBtn label="Download plan" onPress={downloadPdf}><Download size={20} color={c.ink} /></GlassBtn> : undefined} onMore={viewing ? (memberMode ? startEdit : () => setPageMenu(true)) : undefined} moreLabel={viewing && memberMode ? 'Edit' : 'More'} moreIcon={viewing && memberMode ? <Pencil size={20} color={c.ink} /> : undefined} onTitle={() => { if (memberMode) setPageMenu(true); else { setNameMode('details'); setNameOpen(true); } }} />
      {viewing ? null : <LinearGradient pointerEvents="none" colors={['rgba(14,17,22,0)', c.bg, c.bg]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 120 }} />}
      {/* One primary action (Done) and one quick add. Supersets are made with the link between two exercises, Copy day is in the plan options, so neither needs a floating button. */}
      <View pointerEvents="box-none" style={{ display: viewing ? 'none' : 'flex', position: 'absolute', left: 0, right: 0, bottom: Math.max(ins.bottom, 12) + 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {diet && fromView ? null : diet ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancel, leave without saving"
            onPress={() => goBack(memberMode ? '/member/' + memberParam : '/plans')}
            style={{ flex: 1, height: 56, borderRadius: 28, backgroundColor: 'transparent', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}
          >
            <LiquidSurface radius={28} dark={0.25} />
            <View style={{ zIndex: 1 }}><Text style={{ fontFamily: font.geist600, fontSize: 16, color: c.ink }}>Cancel</Text></View>
          </Pressable>
        ) : dayFlags[day] ? null : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add an exercise"
            accessibilityState={{ disabled: locked }}
            onPress={addExercises}
            style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: 'transparent', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', opacity: locked ? 0.4 : 1 }}
          >
            <LiquidSurface radius={28} dark={0.25} />
            <View style={{ zIndex: 1 }}><Plus size={24} color={c.ink} /></View>
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Done, save the plan"
          accessibilityState={{ disabled: viewing || (fromView && !changed) }}
          disabled={viewing || (fromView && !changed)}
          onPress={save}
          style={{ flex: 1, height: 56, borderRadius: 28, backgroundColor: viewing || (fromView && !changed) ? c.surface2 : c.white, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}
        >
          <Check size={20} color={viewing || (fromView && !changed) ? c.muted : c.dark} />
          <Text style={{ fontFamily: font.geist600, fontSize: 16, color: viewing || (fromView && !changed) ? c.muted : c.dark }}>Done</Text>
        </Pressable>
      </View>

      <Sheet visible={lightSheet !== null} onClose={() => setLightSheet(null)}>
        {(() => {
          const lt = lightSheet ? (lightSheet.kind === 'warm' ? warm : cool).find((x) => x.id === lightSheet.id) : undefined;
          if (!lightSheet || !lt) return null;
          const unitLabel = lt.unit === 'reps' ? 'Reps' : lt.unit === 'min' ? 'Minutes' : 'Seconds';
          return (
            <>
              <SheetTitle title={lt.name} sub={(lightSheet.kind === 'warm' ? 'Warm-up' : 'Cool-down') + ', ' + lt.detail} onClose={() => setLightSheet(null)} />
              <View style={{ paddingHorizontal: 16, paddingBottom: 12, gap: 16 }}>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  {lightStep('Sets', lt.sets, (n) => editLight(lightSheet.kind, lt.id, { sets: n }), 1, 6, 1)}
                  {lightStep(unitLabel, lt.amt, (n) => editLight(lightSheet.kind, lt.id, { amt: n }), 1, lt.unit === 'sec' ? 300 : 60, lt.unit === 'sec' ? 5 : 1)}
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {(['sec', 'min', 'reps'] as const).map((u) => (
                    <Pressable key={u} accessibilityRole="button" accessibilityState={{ selected: lt.unit === u }} accessibilityLabel={u === 'sec' ? 'Seconds' : u === 'min' ? 'Minutes' : 'Reps'} onPress={() => editLight(lightSheet.kind, lt.id, { unit: u, amt: u === 'sec' ? 30 : u === 'min' ? 3 : 10 })} style={{ height: 44, paddingHorizontal: 18, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: lt.unit === u ? c.white : c.surface2 }}>
                      <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: lt.unit === u ? c.dark : c.ink }}>{u === 'sec' ? 'Seconds' : u === 'min' ? 'Minutes' : 'Reps'}</Text>
                    </Pressable>
                  ))}
                </View>
                <Button label="Done" kind="white" height={56} onPress={() => setLightSheet(null)} />
              </View>
            </>
          );
        })()}
      </Sheet>
      <Sheet visible={copyFromFor !== null} onClose={() => setCopyFromFor(null)}>
        <SheetTitle title={'Copy to ' + (copyFromFor !== null ? dn(copyFromFor) : 'this day')} sub="Pick the day to copy from. What is on this day is replaced." onClose={() => setCopyFromFor(null)} />
        <View style={{ paddingHorizontal: 16, paddingBottom: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {Array.from({ length: N }, (_, i) => {
            if (i === copyFromFor) return null;
            const filled = has(i);
            return (
              <Pressable key={i} accessibilityRole="button" accessibilityLabel={dn(i) + (filled ? '' : ', empty')} disabled={!filled} onPress={() => copyDayFrom(i)} style={{ height: 40, borderRadius: 20, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: c.surface2, opacity: filled ? 1 : 0.4 }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.ink }}>{dn(i)}</Text>
              </Pressable>
            );
          })}
        </View>
      </Sheet>

      {fromView && editing ? (
        <>
          {leaveAsk ? <Pressable accessibilityLabel="Close" onPress={closeLeave} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 60 }} /> : null}
          <LiquidMorph top={ins.top + 8 + 6} open={leaveAsk} onOpen={() => (changed ? openLeave() : setEditing(false))} label="Cancel" closedSize={[88, 44]} openSize={[280, 182]} closed={<Text style={{ fontFamily: font.geist600, fontSize: 15, color: c.ink }}>Cancel</Text>}>
            <View style={{ padding: 16, gap: 14 }}>
              <View style={{ gap: 4 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>Discard changes?</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>Your edits to this plan will be lost. The plan goes back to how it was before you started editing.</Text>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Discard changes" onPress={() => { haptic.warn(); discard(); }} style={({ pressed }) => ({ height: 48, borderRadius: 24, backgroundColor: pressed ? 'rgba(255,122,112,0.22)' : 'rgba(255,122,112,0.14)', alignItems: 'center', justifyContent: 'center' })}>
                <Text style={{ fontFamily: font.geist600, fontSize: 16, color: c.red }}>Discard changes</Text>
              </Pressable>
            </View>
          </LiquidMorph>
        </>
      ) : null}


      <Sheet visible={copyFood !== null} onClose={() => setCopyFood(null)}>
        <SheetTitle title="Copy to another meal" sub="The food is added to the meal you pick." onClose={() => setCopyFood(null)} />
        <View style={{ paddingHorizontal: 16, gap: 8, paddingBottom: 8 }}>
          {meals.filter((x) => x.id !== copyFood?.mealId).map((x) => (
            <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={'Copy to ' + x.name} onPress={() => {
              const src = meals.find((y) => y.id === copyFood?.mealId)?.items.find((i) => i.id === copyFood?.foodId);
              if (src) { setMeals((arr) => arr.map((y) => (y.id === x.id ? { ...y, items: [...y.items, { ...src, id: foodStamp() }] } : y))); showToast(src.name + ' copied to ' + x.name); }
              setCopyFood(null);
            }} style={{ minHeight: 56, borderRadius: 18, backgroundColor: c.surface2, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={{ flex: 1, fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{x.name}</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{x.time || 'No time set'}</Text>
            </Pressable>
          ))}
          {meals.length < 2 ? <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 21, color: c.muted, textAlign: 'center', paddingVertical: 16 }}>There is no other meal on this day yet.</Text> : null}
        </View>
      </Sheet>

      <Sheet visible={timeFor !== null} onClose={() => setTimeFor(null)}>
        <SheetTitle title={'Time for ' + (mealOf(timeFor)?.name ?? 'the meal')} sub="When the member should eat it." onClose={() => setTimeFor(null)} />
        <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 360 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {TIMES.map((t) => {
            const on = mealOf(timeFor)?.time === t;
            return (
              <Pressable key={t} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={t} onPress={() => { if (timeFor) patchMeal(timeFor, { time: t }); setTimeFor(null); }} style={{ height: 40, borderRadius: 20, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: on ? c.white : c.surface2 }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{t}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        {mealOf(timeFor)?.time ? (
          <View style={{ paddingHorizontal: 16, paddingTop: 4 }}>
            <Button label="Remove the time" kind="dark" height={52} onPress={() => { if (timeFor) patchMeal(timeFor, { time: '' }); setTimeFor(null); }} />
          </View>
        ) : null}
      </Sheet>

      <Sheet visible={renameFor !== null} onClose={() => setRenameFor(null)}>
        <SheetTitle title="Rename meal" onClose={() => setRenameFor(null)} />
        <View style={{ paddingHorizontal: 16, gap: 16, paddingBottom: 8 }}>
          <Field solid value={mealText} onChangeText={setMealText} placeholder="Meal name" accessibilityLabel="Meal name" autoFocus returnKeyType="done" onSubmitEditing={() => { if (renameFor && mealText.trim()) patchMeal(renameFor, { name: mealText.trim() }); setRenameFor(null); }} />
          <Button label="Save name" kind="white" height={56} disabled={!mealText.trim()} onPress={() => { if (renameFor) patchMeal(renameFor, { name: mealText.trim() }); setRenameFor(null); }} />
        </View>
      </Sheet>

      <Sheet visible={tipFor !== null} onClose={() => setTipFor(null)}>
        <SheetTitle title="Workout tip for this meal" sub="The member sees it with the meal." onClose={() => setTipFor(null)} />
        <View style={{ paddingHorizontal: 16, gap: 16, paddingBottom: 8 }}>
          <NoteField value={mealText} onChangeText={setMealText} placeholder="For example, a 10 minute walk after this meal" accessibilityLabel="Workout tip" minHeight={120} />
          <Button label={mealText.trim() ? 'Save tip' : 'Remove tip'} kind="white" height={56} onPress={() => { if (tipFor) patchMeal(tipFor, { workout: mealText.trim() || undefined }); setTipFor(null); }} />
        </View>
      </Sheet>

      <Sheet visible={noteFor !== null} onClose={() => setNoteFor(null)}>
        <SheetTitle title="Note for this meal" sub="The member sees it with the meal." onClose={() => setNoteFor(null)} />
        <View style={{ paddingHorizontal: 16, gap: 16, paddingBottom: 8 }}>
          <NoteField value={mealText} onChangeText={setMealText} placeholder="For example, have this within an hour of training" accessibilityLabel="Meal note" minHeight={120} />
          <Button label={mealText.trim() ? 'Save note' : 'Remove note'} kind="white" height={56} onPress={() => { if (noteFor) patchMeal(noteFor, { note: mealText.trim() || undefined }); setNoteFor(null); }} />
        </View>
      </Sheet>

      <Sheet visible={copyFor !== null} onClose={() => setCopyFor(null)}>
        <SheetTitle title={'Copy ' + (mealOf(copyFor)?.name ?? 'meal') + ' to'} sub="Pick the days. It is added as it is, with its foods, time and note." onClose={() => setCopyFor(null)} />
        <View style={{ paddingHorizontal: 16, gap: 16, paddingBottom: 8 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {Array.from({ length: N }, (_, i) => {
              if (i === day) return null;
              const on = copyDays.includes(i);
              return (
                <Pressable key={i} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={dn(i)} onPress={() => setCopyDays((x) => (on ? x.filter((y) => y !== i) : [...x, i]))} style={{ height: 40, borderRadius: 20, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: on ? c.white : c.surface2 }}>
                  <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{dn(i)}</Text>
                </Pressable>
              );
            })}
          </View>
          <Button label={copyDays.length ? 'Copy to ' + copyDays.length + (copyDays.length === 1 ? ' day' : ' days') : 'Pick the days'} kind="white" height={56} disabled={!copyDays.length} onPress={copyMeal} />
        </View>
      </Sheet>

      <Sheet visible={mealAsk} onClose={() => setMealAsk(false)}>
        <SheetTitle title="Add a meal" sub="Name it. You add the foods to it next." onClose={() => setMealAsk(false)} />
        <View style={{ paddingHorizontal: 16, gap: 16, paddingBottom: 8 }}>
          <Field solid value={newMealName} onChangeText={setNewMealName} placeholder={suggestMeal()} accessibilityLabel="Meal name" onSubmitEditing={addMeal} returnKeyType="done" autoFocus />
          <Button label="Add meal" kind="white" height={56} onPress={addMeal} />
        </View>
      </Sheet>

      <Sheet visible={editFor !== null} onClose={() => setEditFor(null)}>
        <SheetTitle title="Edit exercise" sub="Sets, reps and weight are edited on the card." onClose={() => setEditFor(null)} />
        {editFor && exs.find((e) => e.id === editFor) ? (
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8 }}>
            <ExerciseForm
              key={editFor}
              initial={(() => {
                const e = exs.find((x) => x.id === editFor)!;
                return { name: e.name, muscle: e.muscles.split(',')[0].trim(), equipment: '', kind: e.type === 'Weighted' ? 'Weights' : e.type };
              })()}
              cta="Save changes"
              onSave={(v) => {
                onSaving();
                setExs((arr) => arr.map((e) => {
                  if (e.id !== editFor) return e;
                  const type: Exercise['type'] = v.kind === 'Weights' ? 'Weighted' : v.kind;
                  // when how it is done changes, the sets follow: seconds for timed, no weight for bodyweight, a starting weight for weights
                  const sets = e.sets.map((s) => (type === e.type ? s : type === 'Timed' ? { ...s, w: 0, r: 45 } : type === 'Bodyweight' ? { ...s, w: 0, r: s.r > 30 ? 12 : s.r } : { ...s, w: s.w || 20, r: s.r > 30 ? 10 : s.r }));
                  const rest = e.muscles.split(',').slice(1).join(',').trim();
                  return { ...e, name: v.name, type, sets, muscles: rest && v.muscle === e.muscles.split(',')[0].trim() ? e.muscles : v.muscle };
                }));
                setEditFor(null);
                showToast('Exercise updated');
              }}
            />
          </ScrollView>
        ) : null}
      </Sheet>

      {nameOpen && nameMode === 'details' ? (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 60, backgroundColor: c.bg }}>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: ins.top + 8 + 56 + 12, paddingHorizontal: 16, paddingBottom: Math.max(ins.bottom, 12) + 120, gap: 28 }}>
            <View style={{ gap: 6 }}>
              <Text accessibilityRole="header" style={{ fontFamily: font.outfit600, fontSize: 30, lineHeight: 36, color: c.ink }}>Plan details</Text>
              <Txt variant="sub">Name it and set the goal{diet ? '' : ', level'} and duration. You can change these any time.</Txt>
            </View>
            <View style={{ gap: 10 }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>Plan name</Text>
              <Field solid value={planName} onChangeText={(v) => { setNameTouched(true); setPlanName(v); }} placeholder={suggested} accessibilityLabel="Plan name" />
            </View>
            <View style={{ gap: 10 }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>Goal</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {GOALS.map((g) => {
                  const on = planGoal === g;
                  return (
                    <Pressable key={g} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { setPlanGoal(g); if (!nameTouched) setPlanName(g + ', ' + planWeeks); }} style={{ height: 48, borderRadius: 24, paddingLeft: 12, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: on ? c.white : c.surface, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                      {(() => { const I = GOAL_ICON[g]; return I ? <I size={18} color={on ? c.dark : c.accent} /> : null; })()}
                      <Text style={{ fontFamily: font.geist500, fontSize: 14.5, lineHeight: 20, color: on ? c.dark : c.ink }}>{g}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            {!diet ? (
              <View style={{ gap: 10 }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>Level</Text>
                <Segmented items={['Beginner', 'Intermediate', 'Advanced']} value={planLevel} onChange={setPlanLevel} />
              </View>
            ) : null}
            {diet ? (
              <View style={{ gap: 10 }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>Food preference</Text>
                {foodChips(44, 22, 16)}
              </View>
            ) : null}
            <View style={{ gap: 10 }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>Plan duration</Text>
              <Segmented items={['4 weeks', '8 weeks', '12 weeks']} value={planWeeks} onChange={(w) => { setPlanWeeks(w); setRp((r) => ({ ...r, weeks: parseInt(w, 10) })); if (!nameTouched) setPlanName(planGoal + ', ' + w); }} />
            </View>
          </ScrollView>
          <PageHeader close onBack={() => setNameOpen(false)} />
          <BottomAction>
            <Button label="Done" height={56} disabled={!planName.trim()} onPress={() => setNameOpen(false)} />
          </BottomAction>
        </View>
      ) : null}

      <Sheet visible={nameOpen && nameMode !== 'details'} onClose={closeName}>
        <SheetTitle title={nameMode === 'save' ? 'Name your plan' : 'Plan details'} sub={nameMode === 'start' ? 'Name it, set the goal and level. You can change these any time.' : 'You can change these any time.'} onClose={closeName} />
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 16, paddingBottom: 8 }}>
          <Field solid value={planName} onChangeText={(v) => { setNameTouched(true); setPlanName(v); }} placeholder={suggested} accessibilityLabel="Plan name" />
          <View style={{ gap: 8 }}>
            <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>Goal</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {GOALS.map((g) => {
                const on = planGoal === g;
                return (
                  <Pressable key={g} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { setPlanGoal(g); if (!nameTouched) setPlanName(g + ', ' + planWeeks); }} style={{ height: 48, borderRadius: 24, paddingLeft: 12, paddingRight: 16, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: on ? c.white : c.surface, borderWidth: 1, borderColor: on ? c.white : c.line }}>
                    {(() => { const I = GOAL_ICON[g]; return I ? <I size={18} color={on ? c.dark : c.accent} /> : null; })()}
                    <Text style={{ fontFamily: font.geist500, fontSize: 14.5, lineHeight: 20, color: on ? c.dark : c.ink }}>{g}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          {!diet ? (
            <View style={{ gap: 8 }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>Level</Text>
              <Segmented items={['Beginner', 'Intermediate', 'Advanced']} value={planLevel} onChange={setPlanLevel} />
            </View>
          ) : null}
          {diet ? (
            <View style={{ gap: 8 }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>Food preference</Text>
              {foodChips(40, 20, 16)}
            </View>
          ) : null}
          <View style={{ gap: 8 }}>
            <Text style={{ fontFamily: font.geist500, fontSize: 13, color: c.muted }}>Plan duration</Text>
            <Segmented items={['4 weeks', '8 weeks', '12 weeks']} value={planWeeks} onChange={(w) => { setPlanWeeks(w); setRp((r) => ({ ...r, weeks: parseInt(w, 10) })); if (!nameTouched) setPlanName(planGoal + ', ' + w); }} />
          </View>
          {nameMode === 'save' ? (
            <>
              <Button label="Save and attach to members" height={56} disabled={!planName.trim()} onPress={() => { setNameOpen(false); setAttachOpen(true); }} />
              <Button label="Save without attaching" kind="dark" height={52} disabled={!planName.trim()} onPress={() => { setNameOpen(false); showToast('“' + planName.trim() + '” saved'); goBack('/plans'); }} />
            </>
          ) : (
            <Button label={nameMode === 'start' ? 'Start building' : 'Done'} height={56} onPress={() => setNameOpen(false)} />
          )}
        </ScrollView>
      </Sheet>

      {attachOpen ? <AttachPlanSheet plan={{ id: 'new-plan', type: 'WORKOUT', kind: diet ? 'diet' : 'workout', days: 4, dots: [], name: planName.trim() || suggested, meta: '', status: 'Not given yet', pinned: false }} visible onClose={() => { setAttachOpen(false); goBack('/plans'); }} onAttached={() => {}} /> : null}

      {/* a member's plan: the three dots open a small menu under them (edit the plan's steps, download the PDF), not a drawer */}
      {pageMenu ? (
        <>
          <Pressable accessibilityLabel="Close menu" onPress={() => setPageMenu(false)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 70 }} />
          <View accessibilityViewIsModal style={{ position: 'absolute', top: ins.top + 8 + 52, right: 16, width: 224, zIndex: 71, padding: 6, borderRadius: 22, backgroundColor: '#242A34', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 12 } as never}>
            {[
              ...(plan && !memberMode ? [{ l: 'View details', I: Info, run: () => { setPageMenu(false); router.push(('/plan-details?id=' + plan.id) as never); } }] : []),
              { l: 'Edit plan', I: Pencil, run: () => { setPageMenu(false); if (memberMode) editSteps(); else startEdit(); } },
              { l: 'Download', I: Download, run: () => { setPageMenu(false); downloadPdf(); } },
            ].map((o) => (
              <Pressable key={o.l} accessibilityRole="button" accessibilityLabel={o.l} onPress={o.run} style={({ pressed }) => ({ height: 48, paddingHorizontal: 14, borderRadius: 14, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: pressed ? 'rgba(255,255,255,0.08)' : 'transparent' })}>
                <o.I size={20} color={c.ink} />
                <Text style={{ flex: 1, fontFamily: font.geist500, fontSize: 15.5, lineHeight: 22, color: c.ink }}>{o.l}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

    </View>
  );
}
