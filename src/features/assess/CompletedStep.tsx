import React from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { Activity, Check, ChevronRight, Dumbbell, Flame, Percent, Ruler, Scale, Utensils, Zap } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import type { Answers } from './flow';

// The page after Finish: "Assessment done", then the numbers worked out from what was entered: BMI with a plain recommendation, the calories the body needs at rest (BMR)
// and in a normal day (TDEE), the four basics, and a quick way to assign a diet or a workout plan.

const ACTIVITY: Record<string, { label: string; factor: number }> = {
  sedentary: { label: 'Sedentary', factor: 1.2 },
  light: { label: 'Lightly active', factor: 1.375 },
  moderate: { label: 'Moderately active', factor: 1.55 },
  very: { label: 'Very active', factor: 1.725 },
};

/** BMI, BMR (Mifflin-St Jeor) and TDEE from what was entered. */
export function bodyNumbers(a: Answers, age: number, female: boolean) {
  const h = a.heightCm / 100;
  const bmi = Math.round((a.weightKg / (h * h)) * 100) / 100;
  const cat = bmi < 18.5
    ? { label: 'Underweight', tone: 'warn' as const, msg: 'Caloric surplus is recommended to gain weight.' }
    : bmi < 25
      ? { label: 'Healthy weight', tone: 'good' as const, msg: 'A balanced diet and regular training will keep this going.' }
      : bmi < 30
        ? { label: 'Overweight', tone: 'warn' as const, msg: 'Caloric deficit is recommended to lose weight.' }
        : { label: 'Obese', tone: 'warn' as const, msg: 'Caloric deficit and regular activity are recommended to lose weight.' };
  const bmr = Math.round(10 * a.weightKg + 6.25 * a.heightCm - 5 * age + (female ? -161 : 5));
  const act = ACTIVITY[a.x.activity as string];
  const tdee = Math.round(bmr * (act?.factor ?? 1.2));
  return { bmi, cat, bmr, tdee, activity: act?.label ?? 'Not entered' };
}

const Card = ({ children, style }: { children: React.ReactNode; style?: object }) => (
  <View style={[{ borderRadius: 22, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, padding: 16, overflow: 'hidden' }, style]}>{children}</View>
);

const Calc = ({ Icon, title, sub, value }: { Icon: React.ComponentType<{ size?: number; color?: string }>; title: string; sub: string; value: string }) => (
  <Card style={{ gap: 6 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon size={17} color={c.accent} /></View>
      <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{title}</Text>
    </View>
    <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{sub}</Text>
    <Text style={{ fontFamily: font.geist600, fontSize: 24, lineHeight: 30, letterSpacing: -0.4, color: c.ink }}>{value}</Text>
  </Card>
);

const Tile = ({ Icon, label, value }: { Icon: React.ComponentType<{ size?: number; color?: string }>; label: string; value: string }) => (
  <Card style={{ flexBasis: '47%', flexGrow: 1, gap: 10 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <View style={{ width: 28, height: 28, borderRadius: 9, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon size={15} color={c.accent} /></View>
      <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{label}</Text>
    </View>
    <Text numberOfLines={2} style={{ fontFamily: font.geist600, fontSize: 18, lineHeight: 24, color: c.ink }}>{value}</Text>
  </Card>
);

// The check on the done page: the disc grows in, the check draws in after it, and the two rings behind it keep breathing slowly.
function DoneCircle() {
  const disc = useSharedValue(0.4);
  const check = useSharedValue(0);
  const ring = useSharedValue(0);
  React.useEffect(() => {
    disc.value = withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) });
    check.value = withDelay(260, withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) }));
    ring.value = withDelay(500, withRepeat(withSequence(withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.sin) })), -1));
  }, [disc, check, ring]);
  const discS = useAnimatedStyle(() => ({ opacity: disc.value < 0.4 ? 0 : (disc.value - 0.4) / 0.6, transform: [{ scale: disc.value }] }));
  const checkS = useAnimatedStyle(() => ({ opacity: check.value, transform: [{ scale: 0.7 + 0.3 * check.value }] }));
  const outer = useAnimatedStyle(() => ({ opacity: 0.7 + 0.3 * ring.value, transform: [{ scale: 0.94 + 0.08 * ring.value }] }));
  const mid = useAnimatedStyle(() => ({ opacity: 0.8 + 0.2 * ring.value, transform: [{ scale: 0.97 + 0.06 * ring.value }] }));
  return (
    <View style={{ width: 188, height: 188, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', width: 188, height: 188, borderRadius: 94, backgroundColor: 'rgba(76,130,247,0.1)' }, outer]} />
      <Animated.View style={[{ position: 'absolute', width: 144, height: 144, borderRadius: 72, backgroundColor: 'rgba(76,130,247,0.18)' }, mid]} />
      <Animated.View style={[{ width: 98, height: 98, borderRadius: 49, backgroundColor: c.btn, alignItems: 'center', justifyContent: 'center', shadowColor: c.btn, shadowOpacity: 0.5, shadowRadius: 22, shadowOffset: { width: 0, height: 8 } }, discS]}>
        <Animated.View style={checkS}><Check size={50} color="#FFFFFF" strokeWidth={3} /></Animated.View>
      </Animated.View>
    </View>
  );
}

export function CompletedStep({ a, name, age, female, kind, onAssign, onReview }: { a: Answers; name: string; age: number; female: boolean; kind: 'diet' | 'workout'; onAssign: (kind: 'diet' | 'workout') => void; onReview: () => void }) {
  const n = bodyNumbers(a, age, female);
  // what the numbers already say about each plan, so the next step starts from them; the kind that was just assessed comes first
  const target = Math.round((n.tdee + (/lose/i.test(a.goal) ? -500 : /gain/i.test(a.goal) ? 300 : 0)) / 10) * 10;
  const LEVEL: Record<string, string> = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };
  const diet = { k: 'diet' as const, title: 'Build a diet plan', sub: 'Starts at about ' + target.toLocaleString() + ' kcal a day for ' + a.goal.toLowerCase() + '.' };
  const workout = { k: 'workout' as const, title: 'Build a workout plan', sub: (a.x.level ? LEVEL[a.x.level as string] + ', ' : '') + (a.x.freq ? (a.x.freq === 7 ? 'every day' : a.x.freq + ' days a week') + ', ' : '') + 'for ' + a.goal.toLowerCase() + '.' };
  const steps = kind === 'diet' ? [diet, workout] : [workout, diet];
  const pill = n.cat.tone === 'good' ? { bg: c.goodFill, fg: c.good } : { bg: c.warnFill, fg: c.amber };
  return (
    <Animated.View entering={FadeIn.duration(180)} style={{ gap: 14, paddingTop: 8 }}>
      <View style={{ alignItems: 'center', gap: 6, marginBottom: 10 }}>
        <DoneCircle />
        <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink, textAlign: 'center' }}>Assessment done</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted, textAlign: 'center' }}>{'You have completed ' + name + '’s assessment.'}</Text>
      </View>

      <Card style={{ padding: 0 }}>
        <View style={{ padding: 16, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>Body mass index</Text>
            <Text style={{ fontFamily: font.geist400, fontSize: 32, lineHeight: 38, letterSpacing: -1, color: c.ink }}>{n.bmi.toFixed(2)}</Text>
          </View>
          <View style={{ alignSelf: 'flex-start', height: 26, borderRadius: 13, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: pill.bg }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 12.5, lineHeight: 18, color: pill.fg }}>{n.cat.label}</Text>
          </View>
          <View accessible accessibilityLabel={'BMI ' + n.bmi.toFixed(1) + ', ' + n.cat.label} style={{ height: 8, marginTop: 4 }}>
            <View style={{ flex: 1, flexDirection: 'row', gap: 3 }}>
              <View style={{ flex: 17.5, borderRadius: 4, backgroundColor: 'rgba(76,130,247,0.55)' }} />
              <View style={{ flex: 32.5, borderRadius: 4, backgroundColor: c.good }} />
              <View style={{ flex: 25, borderRadius: 4, backgroundColor: 'rgba(245,180,84,0.6)' }} />
              <View style={{ flex: 25, borderRadius: 4, backgroundColor: 'rgba(255,122,112,0.55)' }} />
            </View>
            <View style={{ position: 'absolute', top: -4, left: Math.min(Math.max((n.bmi - 15) / 20, 0), 1) * 100 + '%', width: 4, height: 16, marginLeft: -2, borderRadius: 2, backgroundColor: '#FFFFFF' }} />
          </View>
        </View>
        <View style={{ paddingHorizontal: 16, paddingVertical: 14, backgroundColor: c.goodFill }}>
          <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.good }}>{n.cat.msg}</Text>
        </View>
      </Card>

      <Calc Icon={Flame} title="Basal metabolic rate" sub="BMR is the number of calories the body needs to function at rest in a day." value={n.bmr.toLocaleString() + ' kcal'} />
      <Calc Icon={Zap} title="Total daily energy expenditure" sub="TDEE is the total calories the body burns in a day, including all activity." value={n.tdee.toLocaleString() + ' kcal'} />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <Tile Icon={Scale} label="Body weight" value={a.weightKg + ' kg'} />
        <Tile Icon={Ruler} label="Height" value={a.heightCm + ' cm'} />
        <Tile Icon={Percent} label="Body fat" value={a.fatNotSure ? 'Not sure' : a.bodyFat == null ? 'Not entered' : a.bodyFat + '%'} />
        <Tile Icon={Activity} label="Activity level" value={n.activity} />
      </View>

      <View style={{ gap: 10, marginTop: 6 }}>
        <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 12.5, lineHeight: 17, letterSpacing: 1.2, color: c.muted }}>NEXT, BUILD THE PLAN</Text>
        <Card style={{ padding: 0 }}>
          {steps.map((r, i) => (
            <Pressable key={r.k} accessibilityRole="button" accessibilityLabel={r.title + '. ' + r.sub} onPress={() => onAssign(r.k)} style={({ pressed }) => ({ minHeight: 76, paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 14, borderTopWidth: i ? 1 : 0, borderTopColor: c.line, backgroundColor: pressed ? c.surface2 : 'transparent' })}>
              <View style={{ width: 46, height: 46, borderRadius: 15, backgroundColor: r.k === 'diet' ? c.warnFill : c.accentFill, alignItems: 'center', justifyContent: 'center' }}>
                {r.k === 'diet' ? <Utensils size={22} color={c.amber} /> : <Dumbbell size={22} color={c.accent} />}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{r.title}</Text>
                <Text numberOfLines={2} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{r.sub}</Text>
              </View>
              <ChevronRight size={18} color={c.muted} />
            </Pressable>
          ))}
        </Card>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Review the answers" onPress={onReview} hitSlop={8} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center' }}>
        <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>Review the answers</Text>
      </Pressable>
    </Animated.View>
  );
}
