import React, { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import type { Member } from '@/mock/data';
import type { Activity } from '@/mock/activity';
import { genderOf } from '@/mock/activity';
import type { Story } from '@/mock/memberStory';
import { improvedCount, testsFor } from '@/mock/assessments';
import { sharedPhotos } from '@/mock/photos';
import { BmiBar } from '@/ui/BmiBar';
import { AssessmentHistoryBody } from '@/components/AssessmentHistory';
import { Bars, Big, Box, Eyebrow, FLAME, Mini, Rule, Sect, Small, Tag, Title } from './parts';
import { MAIN_TRENDS, MusclesCard, TrendRows, TrendList, otherTrendsFor } from './TrendCards';

// How the member is changing. The trend cards are the member app's own: weight, diet and workouts first, then the other trends.

function Row({ title, value, onPress }: { title: string; value: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title + ', ' + value + ', open'} onPress={onPress} style={{ minHeight: 56, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Text style={{ flex: 1, fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: c.ink }}>{title}</Text>
      <Small>{value}</Small>
      <ChevronRight size={18} color={c.muted} />
    </Pressable>
  );
}

export function ProgressTab({ m, story, act, due, firstTime, added, onAddPhoto }: { m: Member; story: Story; act: Activity; due: { status: string; tone: string; day: string; month: string; kind: string } | undefined; firstTime: boolean; added: { id: string; pose: string; uri: string }[]; onAddPhoto: () => void }) {
  const [history, setHistory] = useState(false);
  const [allPics, setAllPics] = useState(false);
  const first = m.name.split(' ')[0];
  const st = story.stage;
  const fresh = st === 'start';
  const female = genderOf(m) === 'Female';
  const open = (k: string) => router.push(('/trend/' + k + '?m=' + m.id) as never);

  const lose = /Lose/i.test(m.goal);
  const verb = lose ? 'Losing' : /Gain|Build/i.test(m.goal) ? 'Gaining' : 'Improving';
  const clause = st === 'behind' ? ['behind pace', c.amber] : st === 'away' ? ['away ' + story.awayDays + ' days', c.accent] : st === 'goal' ? ['goal in reach', c.good] : story.paceDelta >= 0.03 ? ['ahead of pace', c.good] : ['on pace', c.good];

  // the lift to show large
  const lead = story.lifts.find((l) => l.isNew) ?? story.lifts[0];

  // assessments
  const tests = testsFor(m.weightKg, m.age % 4);
  const improved = improvedCount(tests);
  const assessed = m.pt || !!m.plan;

  const pics = [...added.map((p) => ({ pose: p.pose, date: 'Added by you', uri: p.uri })), ...sharedPhotos(m.name, 9, female).map((uri, i) => ({ pose: ['Front', 'Side', 'Back'][i % 3], date: ['20 Nov', '20 Oct', '20 Sep'][Math.floor(i / 3)], uri }))];
  const shown = allPics ? pics : pics.slice(0, 3);

  return (
    <View>
      {fresh ? (
        <Box style={{ gap: 6, marginTop: 24 }}>
          <Title size={18}>Nothing to compare yet</Title>
          <Small>{'Trends start after the first assessment. Until then ' + first + '’s weight, meals and workouts will fill in here.'}</Small>
        </Box>
      ) : (
        <>
          <Text accessibilityRole="header" style={{ marginTop: 24, fontFamily: font.geist400, fontSize: 26, lineHeight: 34, letterSpacing: -0.8, color: c.ink }}>
            {verb + ', '}<Text style={{ color: clause[1] }}>{clause[0]}</Text>
          </Text>
          <View style={{ marginTop: 16 }}><TrendList m={m} story={story} keys={MAIN_TRENDS} /></View>
          <View style={{ height: 12 }} />
          <MusclesCard m={m} story={story} />
          <Eyebrow>Other trends</Eyebrow>
          <TrendRows m={m} story={story} keys={otherTrendsFor(m)} />

          {lead ? (
            <>
              <Sect title="Strength" action="All lifts" onAction={() => open('lifts')} />
              <View style={{ gap: 12 }}>
                <Box onPress={() => open('lifts')} label={lead.n + ' progress, open'} style={{ gap: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Title>{lead.n}</Title>
                    {lead.isNew ? <Tag text="New PR" tone="flame" /> : null}
                  </View>
                  <Big value={String(lead.kg)} unit={'kg x ' + lead.reps + ', ' + lead.day} />
                  <Bars values={lead.pts} max={lead.kg} cur={lead.pts.length - 1} colorOf={(_, i) => (i === lead.pts.length - 1 ? FLAME : c.accent)} h={56} />
                </Box>
                <Box pad={0}>
                  {story.lifts.filter((l) => l !== lead).map((l, i, a) => (
                    <React.Fragment key={l.n}>
                      <Row title={l.n} value={l.kg + ' kg x ' + l.reps} onPress={() => open('lifts')} />
                      {i < a.length - 1 ? <Rule /> : null}
                    </React.Fragment>
                  ))}
                </Box>
              </View>
            </>
          ) : null}

          <Eyebrow>Body</Eyebrow>
          <Box onPress={() => router.push(('/body/' + m.id) as never)} label="Body composition, open" style={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              {[[m.weightKg.toFixed(1), 'Weight kg'], [(m.weightKg / Math.pow(m.heightCm / 100, 2)).toFixed(1), 'BMI'], [(24.5 + (m.age % 4) / 2).toFixed(1) + '%', 'Body fat']].map(([v, l]) => (
                <View key={l} style={{ flex: 1, alignItems: 'center' }}><Big value={v} size={26} /><Small>{l}</Small></View>
              ))}
            </View>
            <BmiBar bmi={m.weightKg / Math.pow(m.heightCm / 100, 2)} />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 14, color: c.accent }}>See the full composition</Text>
              <ChevronRight size={16} color={c.accent} />
            </View>
          </Box>
        </>
      )}

      <Eyebrow>Assessments</Eyebrow>
      <Box style={{ gap: 12 }}>
        {due ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View>
              <Small>{firstTime ? 'First assessment' : due.kind}</Small>
              <Big value={due.status.replace(/^In /, '').replace(/^Overdue /, '')} size={30} />
              <Small color={due.tone === 'warn' ? c.amber : c.muted}>{(due.status.startsWith('Overdue') ? 'Overdue, was due ' : 'Due ') + due.day + ' ' + due.month}</Small>
            </View>
            <Mini label={firstTime ? 'Assess' : 'Reassess'} onPress={() => router.push((firstTime ? '/assess?m=' + m.id + '&kind=workout' : '/reassess?m=' + m.id) as never)} />
          </View>
        ) : (
          <Small>{assessed ? 'No assessment is due.' : 'No assessment yet.'}</Small>
        )}
        {assessed ? (
          <>
            <Rule />
            <Pressable accessibilityRole="button" accessibilityLabel={history ? 'Hide assessment history' : 'Open assessment history'} onPress={() => setHistory((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Title>{improved + ' of ' + tests.length + ' improved'}</Title>
              <Text style={{ fontFamily: font.geist600, fontSize: 14, color: c.accent }}>{history ? 'Hide history' : 'Open history'}</Text>
            </Pressable>
          </>
        ) : null}
      </Box>
      {history && assessed ? <View style={{ marginTop: 8 }}><AssessmentHistoryBody id={m.id} /></View> : null}

      <Sect title="Photos" action="Add photo" onAction={onAddPhoto} />
      {pics.length ? (
        <>
          <Small style={{ marginTop: -6, marginBottom: 10 }}>{(pics.length - added.length) + ' shared by ' + first + '. Latest ' + (pics.find((p) => p.date !== 'Added by you')?.date ?? '')}</Small>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {shown.map((p, i) => (
              <Pressable key={i} accessibilityRole="button" accessibilityLabel={p.pose + ' picture, ' + p.date} onPress={() => router.push(('/photo?uris=' + encodeURIComponent(p.uri)) as never)} style={{ width: '31.6%', aspectRatio: 0.78, borderRadius: 16, overflow: 'hidden', backgroundColor: c.surface2 }}>
                <Image source={{ uri: p.uri }} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
                <View style={{ position: 'absolute', left: 6, bottom: 6, height: 22, borderRadius: 11, paddingHorizontal: 8, justifyContent: 'center', backgroundColor: 'rgba(14,17,22,0.7)' }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 11.5, lineHeight: 16, color: '#FFFFFF' }}>{p.pose}</Text>
                </View>
              </Pressable>
            ))}
          </View>
          {pics.length > 3 ? <View style={{ marginTop: 12 }}><Mini kind="grey" label={allPics ? 'Show latest only' : 'View all ' + pics.length} onPress={() => setAllPics((v) => !v)} /></View> : null}
        </>
      ) : (
        <Box><Small>{first + ' has not shared a picture yet.'}</Small></Box>
      )}
    </View>
  );
}
