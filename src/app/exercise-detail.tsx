import React, { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn } from 'react-native-reanimated';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Anchor, Armchair, Bike, Cog, Dumbbell, Flame, Hand, Pause, Pencil, PersonStanding, Play, RectangleHorizontal, Shirt, Spline, Timer, Waypoints, Weight } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { library } from '@/mock/data';
import { findExercise } from '@/mock/exercises';
import { clipFor } from '@/mock/clips';
import { FocusArea } from '@/components/FocusArea';
import { CardEdge } from '@/ui/Glass';
import { Glow, PageHeader } from '@/ui/Shell';
import { Label } from '@/components/PlanFormParts';
import { goBack } from '@/ui/nav';

// One exercise from the library, to read. Opened by pressing and holding it on the Add exercise page. Edit changes the exercise in the library.

const chip = (t: string, tone?: 'accent') => (
  <View key={t} style={{ height: 30, borderRadius: 15, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: tone ? 'rgba(47,107,234,0.14)' : c.surface2 }}>
    <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 18, color: tone ? c.accent : c.ink }}>{t}</Text>
  </View>
);

// The real clip of the exercise: its still frame shows until it is played, then it loops without sound.
function Clip({ video, thumb, playing }: { video: number; thumb: number; playing: boolean }) {
  const player = useVideoPlayer(video, (p) => { p.loop = true; p.muted = true; });
  useEffect(() => { if (playing) player.play(); else player.pause(); }, [playing, player]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.white }}>
      <VideoView player={player} nativeControls={false} contentFit="contain" allowsPictureInPicture={false} style={{ width: '100%', height: '100%' }} />
      {!playing ? <Image accessible={false} source={thumb} resizeMode="contain" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} /> : null}
    </View>
  );
}

const head = { fontFamily: font.geist600, fontSize: 12, lineHeight: 16, letterSpacing: 1.2, color: c.muted, textAlign: 'center' as const };
const pill = (t: string) => (
  <View key={t} style={{ height: 44, minWidth: 52, paddingHorizontal: 16, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.white }}>
    <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.dark }}>{t}</Text>
  </View>
);

export default function ExerciseDetail() {
  const [playing, setPlaying] = useState(false);
  const ins = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [, bump] = useState(0);
  useFocusEffect(useCallback(() => { bump((n) => n + 1); }, []));
  const ex = findExercise(id);
  const lib = !ex ? library.find((x) => x.id === id) : undefined;
  const item = ex ?? lib;
  const top = Math.max(ins.top, 0) + 8 + 56 + 12;
  const clip = item ? clipFor(item.name) : undefined;
  if (!item) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <PageHeader title="Exercise" onBack={() => goBack('/library')} />
        <Text style={{ paddingTop: top + 24, textAlign: 'center', fontFamily: font.geist400, fontSize: 15, color: c.muted }}>This exercise is not in the library.</Text>
      </View>
    );
  }
  const also = ex ? (ex.secondary?.length ? ex.secondary : item.muscles.split(',').map((x) => x.trim()).filter((x) => x && x !== ex.group)) : [];
  const timed = !!ex?.timed;
  // the sets as one line: 3 x 8, 40 kg (or a range when the sets differ); an exercise with no sets of its own gets a plain suggestion
  const sets = ex?.sets ?? [];
  const reps = sets.map((x) => parseInt(x.a, 10) || 0);
  const kgs = sets.map((x) => parseFloat(x.kg) || 0);
  const span = (a: number[], u: string) => (a.length && Math.max(...a) > 0 ? (Math.min(...a) === Math.max(...a) ? String(a[0]) : Math.min(...a) + ' to ' + Math.max(...a)) + u : '');
  const plan = sets.length
    ? sets.length + ' x ' + span(reps, timed ? ' sec' : '') + (span(kgs, timed ? ' km' : ' kg') ? ', ' + span(kgs, timed ? ' km' : ' kg') : '') + (sets[0].rest ? ', rest ' + sets[0].rest + ' sec' : '')
    : timed ? '3 x 30 sec' : '3 x 10';
  const TIPS: Record<string, string> = {
    Chest: 'Shoulder blades back and down, lower with control, breathe out as you push.',
    Back: 'Lead with the elbows, keep the chest up and squeeze the shoulder blades at the end.',
    Shoulders: 'Keep the ribs down and the core tight, press without arching the lower back.',
    Arms: 'Keep the elbows still, move slowly and stop if the shoulders take over.',
    Legs: 'Knees follow the toes, keep the chest up and push through the whole foot.',
    Glutes: 'Drive through the heels, squeeze at the top and keep the ribs down.',
    Core: 'Move slowly, keep the lower back long and breathe out on the effort.',
    'Full body': 'Brace first, keep a steady pace and drop the weight if form slips.',
  };
  const tip = ex?.tips || (ex ? TIPS[ex.group] : undefined) || 'Control the lowering part, breathe out as you push and stop if it hurts.';
  // the tiles under the video: total time, the sets and reps, calories
  const setsShown = sets.length || 3;
  const perSet = sets.length ? sets.map((x) => (timed ? parseInt(x.a, 10) || 30 : 40) + (parseInt(String(x.rest), 10) || 60)) : Array.from({ length: 3 }, () => (timed ? 30 : 40) + 60);
  const totalMin = Math.max(1, Math.round(perSet.reduce((a, b) => a + b, 0) / 60));
  const setsLine = sets.length ? setsShown + ' x ' + (span(reps, timed ? ' sec' : '') || (timed ? '30 sec' : '10')) : timed ? '3 x 30 sec' : '3 x 10';
  const kcalShown = ex?.calories ?? Math.round(totalMin * 7);
  // what it needs: the exercise's own equipment and the one that usually goes with it
  const WITH: Record<string, string[]> = { Barbell: ['Barbell', 'Bench'], Dumbbell: ['Dumbbell', 'Bench'], Cable: ['Cable machine', 'Handle'], Machine: ['Machine', 'Adjustable seat'], Bodyweight: ['Exercise mat', 'Bodyweight'], Kettlebell: ['Kettlebell', 'Exercise mat'], Band: ['Resistance band', 'Anchor point'], 'Cardio machine': ['Cardio machine', 'Towel'] };
  const gear = WITH[item.equipment] ?? [item.equipment || 'Exercise mat', item.equipment ? 'Exercise mat' : 'Bodyweight'];
  const gearIcon = (g: string) => (/barbell|dumbbell/i.test(g) ? Dumbbell : /kettlebell/i.test(g) ? Weight : /cable/i.test(g) ? Waypoints : /handle|grip/i.test(g) ? Hand : /bench/i.test(g) ? RectangleHorizontal : /seat/i.test(g) ? Armchair : /mat/i.test(g) ? RectangleHorizontal : /machine/i.test(g) && !/cardio/i.test(g) ? Cog : /anchor/i.test(g) ? Anchor : /band/i.test(g) ? Spline : /cardio|bike/i.test(g) ? Bike : /towel/i.test(g) ? Shirt : PersonStanding);
  const steps = ex?.instructions ? ex.instructions.split('\n').map((x) => x.trim()).filter(Boolean) : ['Set up with the equipment and check your position', 'Move slowly and with control through every rep', 'Rest, then repeat for the next set'];
  const rows: { label: string; value: string }[] = [
    ...(ex ? [{ label: 'Main muscle', value: ex.group }] : []),
    ...(also.length ? [{ label: 'Also works', value: also.join(', ') }] : []),
    { label: 'Equipment', value: item.equipment || 'None' },
    ...(ex ? [{ label: 'Type', value: ex.type }, { label: 'Counted in', value: timed ? 'Seconds' : 'Reps' }] : []),
    ...(ex?.calories ? [{ label: 'Calories burned', value: ex.calories + ' kcal' }] : []),
  ];
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Glow k="white" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 16, paddingBottom: 60, gap: 16 }}>
        <Animated.View entering={FadeIn.duration(180)} style={{ gap: 14 }}>
          <View style={{ height: 250, borderRadius: 28, overflow: 'hidden', backgroundColor: clip ? c.white : c.card }}>
            {clip ? <Clip video={clip.video} thumb={clip.thumb} playing={playing} /> : (
              <>
                <LinearGradient colors={['#2F6BEA', '#1E3F8F', '#14224D']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
                <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                  <Dumbbell size={44} color="rgba(255,255,255,0.85)" />
                  <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: 'rgba(255,255,255,0.8)' }}>No form video for this exercise yet</Text>
                </View>
              </>
            )}
            {clip ? (
              <>
                <View style={{ position: 'absolute', top: 12, left: 12, paddingHorizontal: 10, height: 26, borderRadius: 13, backgroundColor: 'rgba(11,11,13,0.72)', justifyContent: 'center' }}>
                  <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 16, color: c.white }}>Form video</Text>
                </View>
                <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
                  <Pressable accessibilityRole="button" accessibilityLabel={playing ? 'Pause form video' : 'Play form video'} onPress={() => setPlaying((v) => !v)} style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(11,11,13,0.72)', alignItems: 'center', justifyContent: 'center' }}>
                    {playing ? <Pause size={24} color={c.white} fill={c.white} /> : <Play size={26} color={c.white} fill={c.white} />}
                  </Pressable>
                </View>
              </>
            ) : null}
          </View>
          <View style={{ flexDirection: 'row', gap: 16, paddingHorizontal: 4, alignItems: 'center' }}>
            <View accessible accessibilityLabel={(timed ? 'Sets and time' : 'Sets and reps') + ', ' + setsLine} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              {timed ? <Timer size={22} color={c.muted} /> : <Dumbbell size={22} color={c.muted} />}
              <View>
                <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{setsLine}</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{timed ? 'Sets and time' : 'Sets and reps'}</Text>
              </View>
            </View>
            <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: c.line }} />
            <View accessible accessibilityLabel={'Calories burned, ' + kcalShown + ' kcal'} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Flame size={22} color={c.muted} />
              <View>
                <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{kcalShown + ' kcal'}</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>Calories burned</Text>
              </View>
            </View>
          </View>
          <View>
            <Label>Equipment</Label>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {gear.map((g) => {
                const GI = gearIcon(g);
                return (
                  <View key={g} accessible accessibilityLabel={g} style={{ flex: 1, minHeight: 72, borderRadius: 22, backgroundColor: c.card, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
                    <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><GI size={22} color={c.muted} /></View>
                    <Text style={{ flex: 1, fontFamily: font.geist600, fontSize: 14.5, lineHeight: 20, color: c.ink }}>{g}</Text>
                    <CardEdge radius={22} />
                  </View>
                );
              })}
            </View>
          </View>
          <FocusArea group={ex?.group ?? item.muscles.split(',')[0].trim()} also={also} />
          <View>
            <Label>Instructions</Label>
            <View>
              {steps.map((x, n) => (
                <View key={n} style={{ flexDirection: 'row', gap: 14 }}>
                  <View style={{ alignItems: 'center' }}>
                    <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.dark }}>{n + 1}</Text>
                    </View>
                    {n < steps.length - 1 ? <View style={{ width: 2, flex: 1, minHeight: 16, backgroundColor: c.line, marginVertical: 4 }} /> : null}
                  </View>
                  <Text style={{ flex: 1, paddingTop: 3, paddingBottom: n < steps.length - 1 ? 18 : 0, fontFamily: font.geist400, fontSize: 15, lineHeight: 22, color: c.ink }}>{x}</Text>
                </View>
              ))}
            </View>
          </View>
          <View style={{ borderRadius: 22, backgroundColor: c.card, padding: 18, gap: 6 }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>Tips</Text>
            <Text style={{ fontFamily: font.geist400, fontSize: 14.5, lineHeight: 22, color: c.muted }}>{tip}</Text>
            <CardEdge radius={22} />
          </View>
        </Animated.View>
      </ScrollView>
      <PageHeader title={item.name} onBack={() => goBack('/library')} onMore={ex ? () => router.push(('/exercise-new?id=' + ex.id) as never) : undefined} moreLabel="Edit" moreIcon={<Pencil size={20} color={c.ink} />} />
    </View>
  );
}
