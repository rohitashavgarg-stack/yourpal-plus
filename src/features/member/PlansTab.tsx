import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Check, ChevronRight, Dumbbell, Utensils } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import type { Member, Request } from '@/mock/data';
import { plans } from '@/mock/data';
import { onKcalTarget, type Story } from '@/mock/memberStory';
import { memberPlanKey, useStore } from '@/state/store';
import { Button } from '@/ui/primitives';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { Big, Box, Eyebrow, Mini, Rule, Segs, Small, Tag, Title } from './parts';

// What the member is on: a change they asked for first, then each plan with how it is going this week, then the ones they followed before.
// Only the trainer makes or edits a plan; the member's own copy changes, never the library plan.
export function PlansTab({ m, story, reqs, onReview }: { m: Member; story: Story; reqs: Request[]; onReview: (r: Request, mode: 'view' | 'decline') => void }) {
  const { memberPlans, showToast } = useStore();
  const [assigned, setAssigned] = useState<{ workout?: string; diet?: string }>({});
  const [changeFor, setChangeFor] = useState<null | 'workout' | 'diet'>(null);
  const first = m.name.split(' ')[0];
  const st = story.stage;
  const locked = st === 'paused' || st === 'expired';
  const workoutId = assigned.workout ?? 'fat4';
  const dietId = assigned.diet ?? 'bal18';
  const workoutName = memberPlans[memberPlanKey(m.id, 'workout')]?.name ?? (assigned.workout ? plans.find((p) => p.id === assigned.workout)?.name : undefined) ?? m.plan;
  const dietName = memberPlans[memberPlanKey(m.id, 'diet')]?.name ?? (assigned.diet ? plans.find((p) => p.id === assigned.diet)?.name : undefined) ?? '1,800 kcal a day';
  const days = m.plan ? (m.plan.includes('3') ? 3 : 4) : 0;
  const editSteps = (kind: 'workout' | 'diet') => {
    const lp = plans.find((p) => p.id === (kind === 'diet' ? dietId : workoutId));
    const origin = memberPlans[memberPlanKey(m.id, kind)]?.origin ?? (lp?.ai ? 'ai' : 'hand');
    router.push(((origin === 'ai' ? '/draft' : '/new-plan') + '?edit=1&kind=' + kind + '&m=' + m.id + '&plan=' + (lp?.id ?? '')) as never);
  };
  const past = [
    ...plans.filter((p) => p.kind === 'workout' && p.name !== workoutName && p.status.startsWith('Given')).slice(0, 2).map((p) => ({ id: p.id, kind: p.kind, name: p.name, label: 'Workout plan', ended: '2 Nov' })),
    ...plans.filter((p) => p.kind === 'diet' && p.name !== dietName && p.status.startsWith('Given')).slice(0, 1).map((p) => ({ id: p.id, kind: p.kind, name: p.name, label: 'Diet plan', ended: '2 Nov' })),
  ];
  const onDays = story.kcal.filter(onKcalTarget).length;
  const need = (kind: 'workout' | 'diet') => (locked ? () => showToast('Plans are view only while the membership is ' + (st === 'paused' ? 'paused' : 'expired')) : kind === 'workout' ? () => editSteps('workout') : () => editSteps('diet'));

  return (
    <View>
      {locked ? (
        <Box style={{ marginTop: 24, gap: 4 }}>
          <Title>Plans are view only</Title>
          <Small>{'The membership is ' + (st === 'paused' ? 'paused' : 'expired') + '. ' + first + '’s plans stay as they are.'}</Small>
        </Box>
      ) : null}

      {!locked ? reqs.map((r) => (
        <Box key={r.id} style={{ marginTop: 24, gap: 10, backgroundColor: c.accentFill }}>
          <Title>{r.tag + ' change asked'}</Title>
          <Small color={c.ink}>{first + ' asked ' + r.time + ' ago. “' + r.quote + '”'}</Small>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Mini label="Edit plan" onPress={() => onReview(r, 'view')} />
            <Mini kind="grey" label="Decline with a message" onPress={() => onReview(r, 'decline')} />
          </View>
        </Box>
      )) : null}

      {m.plan ? (
        <>
          <Eyebrow>Workout plan</Eyebrow>
          <Box style={{ gap: 12 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={'Workout plan, ' + workoutName + ', open'} onPress={() => router.push(('/plan/' + workoutId + '?m=' + m.id) as never)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Title size={18}>{workoutName ?? 'Workout plan'}</Title>
                <Small>By Coach Vikram</Small>
              </View>
              <Tag text="Active" tone="blue" />
              <ChevronRight size={18} color={c.muted} />
            </Pressable>
            <View style={{ gap: 6 }}>
              <Big value={'Week ' + m.week} unit={'of ' + m.weeks} size={28} />
              <View style={{ height: 8, borderRadius: 4, backgroundColor: c.track }}><View style={{ width: Math.round((m.week / m.weeks) * 100) + '%', height: 8, borderRadius: 4, backgroundColor: c.accent }} /></View>
            </View>
            <View style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Small color={c.ink}>This week</Small><Small>{Math.min(story.streak.weekDone, days) + ' of ' + days + ' workouts'}</Small></View>
              <Segs n={days} done={Math.min(story.streak.weekDone, days)} />
            </View>
            <Small>Next: Thursday, Legs</Small>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Button label="Edit plan" kind="dark" height={44} flex onPress={need('workout')} />
              <Button label="Change plan" kind="dark" height={44} flex onPress={locked ? need('workout') : () => setChangeFor('workout')} />
            </View>
          </Box>

          <Eyebrow>Diet plan</Eyebrow>
          <Box style={{ gap: 12 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={'Diet plan, ' + dietName + ', open'} onPress={() => router.push(('/plan/' + dietId + '?m=' + m.id) as never)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Title size={18}>{dietName}</Title>
                <Small>4 meals a day</Small>
              </View>
              <Tag text="Active" tone="blue" />
              <ChevronRight size={18} color={c.muted} />
            </Pressable>
            <View style={{ gap: 6 }}>
              <Big value={String(onDays)} unit="of 7 days on target" size={28} />
              <View style={{ flexDirection: 'row', gap: 4 }}>
                {story.kcal.map((k, i) => <View key={i} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: onKcalTarget(k) ? c.good : c.track }} />)}
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Button label="Edit plan" kind="dark" height={44} flex onPress={need('diet')} />
              <Button label="Change plan" kind="dark" height={44} flex onPress={locked ? need('diet') : () => setChangeFor('diet')} />
            </View>
          </Box>

          {past.length ? (
            <>
              <Eyebrow>Past plans</Eyebrow>
              <Box pad={0}>
                {past.map((p, i) => (
                  <React.Fragment key={p.id}>
                    <Pressable accessibilityRole="button" accessibilityLabel={p.name + ', ' + p.label + ', ended ' + p.ended + ', open'} onPress={() => router.push(('/plan/' + p.id + '?m=' + m.id) as never)} style={{ minHeight: 68, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>{p.kind === 'diet' ? <Utensils size={18} color={c.muted} /> : <Dumbbell size={18} color={c.muted} />}</View>
                      <View style={{ flex: 1 }}><Title>{p.name}</Title><Small>{p.label + ', ended ' + p.ended}</Small></View>
                      <ChevronRight size={18} color={c.muted} />
                    </Pressable>
                    {i < past.length - 1 ? <Rule /> : null}
                  </React.Fragment>
                ))}
              </Box>
            </>
          ) : null}
        </>
      ) : (
        <>
          <Box style={{ marginTop: 24, gap: 12 }}>
            <Title size={18}>No plan yet</Title>
            <Small>{first + ' can have a workout plan, a diet plan, or both. A PT pack is not needed.'}</Small>
            {locked ? null : (
              <View style={{ gap: 8 }}>
                <Button label="Draft a workout with AI" kind="white" height={52} onPress={() => router.push(('/draft?m=' + m.id + '&kind=workout') as never)} />
                <Button label="Create a plan by hand" kind="dark" height={52} onPress={() => router.push(('/plan/new?kind=workout&m=' + m.id) as never)} />
                <Button label="Pick from the library" kind="dark" height={52} onPress={() => setChangeFor('workout')} />
              </View>
            )}
          </Box>
        </>
      )}

      <Sheet visible={!!changeFor} onClose={() => setChangeFor(null)}>
        <SheetTitle title={(m.plan ? 'Change the ' : 'Pick a ') + (changeFor === 'diet' ? 'diet plan' : 'workout plan')} sub={'For ' + m.name} onClose={() => setChangeFor(null)} />
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingBottom: 8 }}>
          {plans.filter((p) => p.kind === (changeFor === 'diet' ? 'diet' : 'workout')).map((p) => {
            const current = (changeFor === 'diet' ? dietName : workoutName) === p.name;
            return (
              <Pressable key={p.id} accessibilityRole="button" accessibilityState={{ selected: current }} accessibilityLabel={p.name + ', ' + p.meta + (current ? ', current plan' : '')} onPress={() => { setAssigned((x) => ({ ...x, [changeFor === 'diet' ? 'diet' : 'workout']: p.id })); setChangeFor(null); showToast((changeFor === 'diet' ? 'Diet plan' : 'Workout plan') + ' changed to ' + p.name + '. ' + first + ' sees it now'); }} style={{ minHeight: 64, borderRadius: 18, backgroundColor: current ? c.accentFill : c.surface2, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 15.5, lineHeight: 21, color: c.ink }}>{p.name}</Text>
                  <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{p.meta}</Text>
                </View>
                {current ? <Check size={18} color={c.accent} /> : null}
              </Pressable>
            );
          })}
          <Button label="Create a new plan" kind="dark" height={52} onPress={() => { const k = changeFor === 'diet' ? 'diet' : 'workout'; setChangeFor(null); router.push(('/plan/new?kind=' + k + '&m=' + m.id) as never); }} />
        </ScrollView>
      </Sheet>
    </View>
  );
}
