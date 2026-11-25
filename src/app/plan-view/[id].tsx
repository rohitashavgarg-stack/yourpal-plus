import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Copy, Dumbbell, Pencil, Send, Utensils } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { dayExercises, members, plans } from '@/mock/data';
import { STRUCTURE, defaultMeals } from '@/mock/structure';
import { memberById, memberPlanKey, useStore } from '@/state/store';
import { Avatar, Button, Card, Pill, ProgressBar, Txt } from '@/ui/primitives';
import { PageHeader } from '@/ui/Shell';
import { AttachPlanSheet } from '@/components/AttachPlanSheet';
import { CardEdge, SoftGlow } from '@/ui/Glass';

const DAY = ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7'];
const WEEKDAY = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// The page a plan opens to: what it is, who has it, how the weeks go and what each day holds. Editing is one button away.
export default function PlanView() {
  const { id, m: memberParam } = useLocalSearchParams<{ id: string; m?: string }>();
  // Opened from the library the plan has Day 1, Day 2 ...; opened from a member it has that member's real weekdays and progress.
  const who = memberParam ? memberById(memberParam as string) : null;
  const plan = plans.find((p) => p.id === id) ?? plans[0];
  const st = STRUCTURE[plan.id];
  const diet = plan.kind === 'diet';
  const { showToast, memberPlans } = useStore();
  // opened from a member, a plan that member's own copy has a changed name shows that name
  const shownName = (who && memberPlans[memberPlanKey(who.id, plan.kind === 'diet' ? 'diet' : 'workout')]?.name) || plan.name;
  const [attachOpen, setAttachOpen] = useState(false);
  const ins = useSafeAreaInsets();
  const weeks = st.phases.reduce((a, x) => a + x.weeks, 0);
  const given = members.filter((m) => m.plan && plan.name.toLowerCase().includes(m.plan.split(',')[0].toLowerCase())).slice(0, 6);
  const meals = defaultMeals();
  const kcal = meals.reduce((a, m) => a + m.items.reduce((b, f) => b + f.kcal, 0), 0);
  const tint = diet ? '#3CCB9A' : '#4C82F7';
  const Icon = diet ? Utensils : Dumbbell;
  const edit = () => router.push(('/plan/' + plan.id + (who ? '?m=' + who.id : '')) as never);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 88, paddingHorizontal: 16, paddingBottom: 60, gap: 12 }}>
        <Card pad={16}>
          <View pointerEvents="none" style={{ position: 'absolute', right: -50, top: -60 }}>
            <SoftGlow color={tint} size={260} opacity={0.3} />
          </View>
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 60, height: 60, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={28} color={tint} />
              </View>
              <View style={{ flex: 1 }}>
                <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 22, lineHeight: 29, letterSpacing: -0.5, color: c.ink }}>{shownName}</Text>
                <Text style={{ fontFamily: font.geist400, fontSize: 13.5, lineHeight: 19, color: c.muted }}>{plan.meta}</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Pill label={who ? 'Week ' + who.week + ' of ' + who.weeks : weeks + ' weeks'} tone="mute" dot={false} />
              <Pill label={diet ? kcal.toLocaleString() + ' kcal a day' : plan.days + ' days a week'} tone="accent" dot={false} />
              {who ? null : <Pill label={plan.ai ? 'Drafted with AI' : plan.status.startsWith('Given') ? plan.status : 'Not attached'} tone={plan.status.startsWith('Given') ? 'good' : 'mute'} />}
            </View>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Button label="Edit plan" height={52} flex icon={<Pencil size={18} color="#fff" />} onPress={edit} />
              {who ? null : <Button label="Attach" kind="grey" height={52} flex icon={<Send size={17} color={c.ink} />} onPress={() => setAttachOpen(true)} />}
            </View>
          </View>
        </Card>

        {who ? null : (
          <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted, paddingHorizontal: 4 }}>This is a library plan. Changing it does not change the plans already given to members.</Text>
        )}

        {who ? (
          <Card pad={16}>
            <View style={{ gap: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Avatar name={who.name} size={44} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{who.name}</Text>
                  <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>Week {who.week} of {who.weeks}</Text>
                </View>
                <Text style={{ fontFamily: font.geist400, fontSize: 26, letterSpacing: -0.8, color: c.ink }}>{Math.round((who.week / who.weeks) * 100)}%</Text>
              </View>
              <ProgressBar value={who.week / who.weeks} height={8} />
              <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{diet ? 'Followed 6 of the last 7 days' : '1 of 4 workouts done this week'}</Text>
            </View>
          </Card>
        ) : null}

        {who ? null : (
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 4 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>Given to</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 13, color: c.muted }}>{given.length ? given.length + (given.length === 1 ? ' member' : ' members') : 'No one yet'}</Text>
            </View>
            {given.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
                {given.map((mm) => (
                  <Pressable key={mm.id} onPress={() => router.push(('/member/' + mm.id) as never)} accessibilityRole="button" accessibilityLabel={mm.name + ', week ' + mm.week + ' of ' + mm.weeks} style={{ width: 132, borderRadius: 24, backgroundColor: c.card, overflow: 'hidden', paddingVertical: 16, paddingHorizontal: 12, alignItems: 'center', gap: 4 }}>
                    <Avatar name={mm.name} size={72} />
                    <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink, marginTop: 6 }}>{mm.name.split(' ')[0]}</Text>
                    <Text style={{ fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: c.muted }}>Week {mm.week} of {mm.weeks}</Text>
                    <View style={{ alignSelf: 'stretch', marginTop: 6 }}>
                      <ProgressBar value={mm.week / mm.weeks} height={5} />
                    </View>
                    <CardEdge radius={24} />
                  </Pressable>
                ))}
              </ScrollView>
            ) : (
              <Card pad={16}><Txt variant="sub">Not given to anyone yet.</Txt></Card>
            )}
          </View>
        )}

        <Card pad={16}>
          <View style={{ gap: 12 }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>Week by week</Text>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {st.phases.map((ph, i) => (
                <View key={ph.name} style={{ flex: ph.weeks, gap: 6 }}>
                  <View style={{ height: 6, borderRadius: 3, backgroundColor: i === 0 ? c.btn : i === 1 ? 'rgba(76,130,247,0.6)' : 'rgba(76,130,247,0.3)' }} />
                  <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 12.5, color: c.ink }}>{ph.name}</Text>
                  <Text style={{ fontFamily: font.geist400, fontSize: 11.5, color: c.muted }}>{'Weeks ' + (st.phases.slice(0, i).reduce((a, x) => a + x.weeks, 0) + 1) + ' to ' + st.phases.slice(0, i + 1).reduce((a, x) => a + x.weeks, 0)}</Text>
                </View>
              ))}
            </View>
            <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{(diet ? 'The same meals repeat each week.' : 'Week 1 repeats for the next weeks and adds weight and reps as set in the plan.') + (who ? '' : ' Week 2 goes on at Day 8.')}</Text>
          </View>
        </Card>

        <Card pad={0}>
          <View style={{ padding: 16 }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>Every day</Text>
          </View>
          {(who ? WEEKDAY : DAY).map((d, i) => {
            const label = st.days[i];
            const on = !!label;
            return (
              <Pressable key={d} onPress={edit} accessibilityRole="button" accessibilityLabel={d + ', ' + (on ? label : 'rest')} style={{ minHeight: 64, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: c.line }}>
                <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: on ? c.surface2 : 'transparent', borderWidth: on ? 0 : 1, borderStyle: 'dashed', borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: who ? 13 : 15, color: on ? c.accent : c.muted }}>{who ? d.slice(0, 3) : i + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: on ? c.ink : c.muted }}>{d + (on ? (diet ? ', ' + label + ' kcal' : ', ' + label.toLowerCase()) : ', rest')}</Text>
                  {on ? (
                    <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>
                      {diet ? meals.map((m) => m.name).join(', ') : dayExercises.map((e) => e.name).join(', ')}
                    </Text>
                  ) : null}
                </View>
                {on ? <ChevronRight size={18} color={c.muted} /> : null}
              </Pressable>
            );
          })}
          <CardEdge radius={24} />
        </Card>

        <Button label="Duplicate this plan" kind="dark" height={52} icon={<Copy size={18} color={c.ink} />} onPress={() => showToast('Plan duplicated as a draft')} />
      </ScrollView>
      <PageHeader title={shownName} sub={who ? 'For ' + who.name : diet ? 'Diet plan' : 'Workout plan'} />
      <AttachPlanSheet plan={plan} visible={attachOpen} onClose={() => setAttachOpen(false)} onAttached={() => {}} />
    </View>
  );
}
