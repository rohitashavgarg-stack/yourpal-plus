import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { Caps, Heading, NumField, Options, Pills } from './parts';

// The rest of the assessment screens. Every answer lives in one record (`x`), keyed by the name of the step, so the flow can show them again in the summary.
export type X = Record<string, any>;
type P = { x: X; set: (k: string, v: any) => void; name: string };

const Group = ({ t, children }: { t: string; children: React.ReactNode }) => <View style={{ gap: 10 }}><Caps t={t} />{children}</View>;

/** Pick one number from a short run, as round buttons. */
function Grid({ values, value, onChange, label, suffix, text }: { values: number[]; value: number | null; onChange: (n: number) => void; label: string; suffix?: string; text?: (n: number) => string }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {values.map((n) => {
        const on = n === value;
        return (
          <Pressable key={n} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={text ? text(n) : n + (suffix ? ' ' + suffix : '')} onPress={() => onChange(n)} style={{ minWidth: 64, height: 64, paddingHorizontal: 16, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.white : c.surface2 }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 26, color: on ? c.dark : c.ink }}>{text ? text(n) : n}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A choice that skips a test: the test was not done today. */
const SkipLink = ({ on, onPress, label }: { on: boolean; onPress: () => void; label: string }) => (
  <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label} onPress={onPress} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
    <View style={{ width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.white : c.surface2 }}>{on ? <Check size={15} color={c.dark} strokeWidth={3} /> : null}</View>
    <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.ink }}>{label}</Text>
  </Pressable>
);

export function SleepWaterStep({ x, set, name }: P) {
  return (
    <View style={{ gap: 28 }}>
      <Heading title="Sleep and water" sub="On a usual day." />
      <Group t="Sleep"><NumField label="Sleep" unit="hours" value={x.sleep ?? null} onChange={(n) => set('sleep', n)} lo={1} hi={14} decimal hint /></Group>
      <Group t="Water"><NumField label="Water" unit="litres" value={x.water ?? null} onChange={(n) => set('water', n)} lo={0.2} hi={8} decimal hint /></Group>
    </View>
  );
}

export function ActivityStep({ x, set, name }: P) {
  return (
    <View style={{ gap: 20 }}>
      <Heading title={'How active is ' + name + ' day to day?'} sub="Think of a normal day outside the gym." />
      <Options label="Activity level" value={x.activity ?? null} onChange={(v) => set('activity', v)} options={[
        { value: 'sedentary', title: 'Sedentary', sub: 'Desk job, little walking' },
        { value: 'light', title: 'Lightly active', sub: 'On their feet some of the day' },
        { value: 'moderate', title: 'Moderately active', sub: 'Walks a lot or has a physical job' },
        { value: 'very', title: 'Very active', sub: 'Hard physical work most of the day' },
      ]} />
    </View>
  );
}

export function FrequencyStep({ x, set, name }: P) {
  return (
    <View style={{ gap: 24 }}>
      <Heading title={'How many days can ' + name + ' train?'} sub={'Pick what ' + name + ' can keep up, not the most. The plan is built around it.'} />
      <Grid label="Workouts a week" text={(n) => (n === 7 ? 'Daily' : n + 'x')} values={[1, 2, 3, 4, 5, 6, 7]} value={x.freq ?? null} onChange={(n) => set('freq', n)} />
      <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>{x.freq ? (x.freq === 7 ? 'Every day' : x.freq + (x.freq === 1 ? ' day' : ' days') + ' a week') : 'Pick the number of days'}</Text>
    </View>
  );
}

export function LevelStep({ x, set, name }: P) {
  return (
    <View style={{ gap: 20 }}>
      <Heading title={'How much has ' + name + ' trained before?'} sub="This sets the weights and the pace of the first weeks." />
      <Options label="Training level" value={x.level ?? null} onChange={(v) => set('level', v)} options={[
        { value: 'beginner', title: 'Beginner', sub: 'New, or under 6 months' },
        { value: 'intermediate', title: 'Intermediate', sub: '6 months to 2 years' },
        { value: 'advanced', title: 'Advanced', sub: 'Over 2 years, regular' },
      ]} />
    </View>
  );
}

export function FoodStep({ x, set, name }: P) {
  return (
    <View style={{ gap: 28 }}>
      <Heading title={'What does ' + name + ' eat?'} sub="Coach Vikram builds the diet plan from this." />
      <Group t="Diet type"><Options label="Diet type" value={x.diet ?? null} onChange={(v) => set('diet', v)} options={[{ value: 'veg', title: 'Vegetarian' }, { value: 'egg', title: 'Eggetarian' }, { value: 'non', title: 'Non-vegetarian' }, { value: 'vegan', title: 'Vegan' }]} /></Group>
      <Group t="Meals a day"><Grid label="Meals a day" values={[2, 3, 4, 5, 6]} value={x.meals ?? null} onChange={(n) => set('meals', n)} /></Group>
      <Group t="Does not eat"><Pills label="Does not eat" values={x.avoid ?? []} onChange={(v) => set('avoid', v)} options={['Dairy', 'Gluten', 'Nuts', 'Eggs', 'Seafood', 'Red meat', 'Soy', 'Spicy food']} /></Group>
    </View>
  );
}

export function HabitsStep({ x, set, name }: P) {
  return (
    <View style={{ gap: 20 }}>
      <Heading title="Any habits to work on?" sub={'Pick all that fit ' + name + '. No right answers, this only helps the plan.'} />
      <Pills label="Eating habits" values={x.habits ?? []} onChange={(v) => set('habits', v)} options={['Skips breakfast', 'Eats late at night', 'Eats out often', 'Snacks between meals', 'Sugary drinks', 'Alcohol', 'Smokes', 'None of these']} />
    </View>
  );
}

export function BcaStep({ x, set, name }: P) {
  const done = x.bca === 'done';
  return (
    <View style={{ gap: 24 }}>
      <Heading title="Body composition scan" sub={'Scan ' + name + ' on the machine at the gym, then enter the report.'} />
      <Options label="Body composition scan" value={x.bca ?? null} onChange={(v) => set('bca', v)} options={[
        { value: 'done', title: 'Scan done today', sub: 'Enter the numbers from the report' },
        { value: 'later', title: 'Scan later', sub: 'Coach Vikram adds it after the assessment' },
        { value: 'none', title: 'No scanner', sub: 'The photos and measurements stand in' },
      ]} />
      {done ? (
        <View style={{ gap: 14 }}>
          <NumField label="Body fat" unit="%" value={x.bcaFat ?? null} onChange={(n) => set('bcaFat', n)} lo={3} hi={60} decimal />
          <NumField label="Skeletal muscle" unit="kg" value={x.bcaMuscle ?? null} onChange={(n) => set('bcaMuscle', n)} lo={10} hi={80} decimal />
          <NumField label="Visceral fat level" unit="level" value={x.bcaVisc ?? null} onChange={(n) => set('bcaVisc', n)} lo={1} hi={30} />
        </View>
      ) : null}
    </View>
  );
}

export function CardioStep({ x, set, name }: P) {
  const skip = !!x.cardioSkip;
  return (
    <View style={{ gap: 24 }}>
      <Heading title="Cardio test" sub={'Ask ' + name + ' to step on and off a bench for 3 minutes. Take the heart rate one minute after.'} />
      {skip ? null : <NumField label="Heart rate after one minute" unit="bpm" value={x.cardio ?? null} onChange={(n) => set('cardio', n)} lo={40} hi={220} hint />}
      <SkipLink on={skip} onPress={() => set('cardioSkip', !skip)} label="Not done today" />
    </View>
  );
}

export function StrengthStep({ x, set, name }: P) {
  const skip = !!x.strengthSkip;
  return (
    <View style={{ gap: 24 }}>
      <Heading title="Strength test" sub={'The heaviest weight ' + name + ' can lift for 5 clean reps.'} />
      {skip ? null : (
        <View style={{ gap: 14 }}>
          <Group t="Leg press"><NumField label="Leg press" unit="kg" value={x.leg ?? null} onChange={(n) => set('leg', n)} lo={5} hi={500} /></Group>
          <Group t="Bench press"><NumField label="Bench press" unit="kg" value={x.bench ?? null} onChange={(n) => set('bench', n)} lo={5} hi={300} /></Group>
        </View>
      )}
      <SkipLink on={skip} onPress={() => set('strengthSkip', !skip)} label="Not done today" />
    </View>
  );
}

export function FlexStep({ x, set, name }: P) {
  const skip = !!x.flexSkip;
  return (
    <View style={{ gap: 24 }}>
      <Heading title="Flexibility test" sub={'Sit and reach. Measure how far ' + name + '’s fingertips go past the toes, in centimetres. Enter 0 if they stop at the toes.'} />
      {skip ? null : <NumField label="Reach" unit="cm" value={x.flex ?? null} onChange={(n) => set('flex', n)} lo={0} hi={60} hint />}
      <SkipLink on={skip} onPress={() => set('flexSkip', !skip)} label="Not done today" />
    </View>
  );
}

export function BreathStep({ x, set, name }: P) {
  const skip = !!x.breathSkip;
  return (
    <View style={{ gap: 24 }}>
      <Heading title="Breath-hold test" sub={'Time how long ' + name + ' holds a breath after a full inhale.'} />
      {skip ? null : <NumField label="Breath-hold" unit="seconds" value={x.breath ?? null} onChange={(n) => set('breath', n)} lo={5} hi={300} hint />}
      <SkipLink on={skip} onPress={() => set('breathSkip', !skip)} label="Could not do it" />
    </View>
  );
}

export function InjuryStep({ x, set, name }: P) {
  const list: string[] = x.injury ?? [];
  const toggle = (v: string[]) => set('injury', v.includes('None') && !list.includes('None') ? ['None'] : v.filter((i) => i !== 'None' || v.length === 1));
  return (
    <View style={{ gap: 20 }}>
      <Heading title="Anything the plan should work around?" sub={'Pick all that apply to ' + name + '. Coach Vikram keeps these in mind for every exercise and meal.'} />
      <Pills label="Injuries and diseases" values={list} onChange={toggle} options={['None', 'Back pain', 'Knee', 'Shoulder', 'Neck', 'Hip', 'Diabetes', 'High blood pressure', 'Thyroid', 'Asthma', 'PCOS', 'Heart condition']} />
    </View>
  );
}

export function VitalsStep({ x, set, name }: P) {
  return (
    <View style={{ gap: 24 }}>
      <Heading title={name + '’s vitals'} sub="Enter what you measured today and leave out the rest." />
      <Group t="Blood pressure">
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><NumField label="Upper" unit="mmHg" value={x.sys ?? null} onChange={(n) => set('sys', n)} lo={70} hi={220} /></View>
          <View style={{ flex: 1 }}><NumField label="Lower" unit="mmHg" value={x.dia ?? null} onChange={(n) => set('dia', n)} lo={40} hi={140} /></View>
        </View>
      </Group>
      <Group t="Blood sugar"><NumField label="Blood sugar" unit="mg/dL" value={x.sugar ?? null} onChange={(n) => set('sugar', n)} lo={40} hi={500} /></Group>
      <Group t="Resting heart rate"><NumField label="Resting heart rate" unit="bpm" value={x.rhr ?? null} onChange={(n) => set('rhr', n)} lo={30} hi={150} /></Group>
    </View>
  );
}

export function NextStep({ x, set, name }: P) {
  return (
    <View style={{ gap: 20 }}>
      <Heading title={'When should ' + name + ' come back?'} sub="The next assessment shows how far the plan has moved things." />
      <Options label="Next assessment" value={x.next ?? null} onChange={(v) => set('next', v)} options={[
        { value: '4', title: 'In 4 weeks', sub: 'To check a fast start' },
        { value: '6', title: 'In 6 weeks' },
        { value: '8', title: 'In 8 weeks', sub: 'The usual gap' },
        { value: '12', title: 'In 12 weeks' },
      ]} />
    </View>
  );
}
