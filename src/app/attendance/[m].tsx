import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, ChevronRight, ChevronsRight, Clock, FingerprintPattern, LogIn, LogOut, Smartphone } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { memberById } from '@/state/store';
import { visitedOn, visitsBetween, visitTimes } from '@/mock/attendance';
import { TODAY, addDays, dow, fmtDay, shift, sod, windowOf, type Range } from '@/features/member/memberTrend';
import { RoundBtn } from '@/features/member/TrendPage';
import { PageHeader } from '@/ui/Shell';
import { CardEdge, SoftGlow } from '@/ui/Glass';
import { goBack } from '@/ui/nav';

const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Every visit of a member, as on the trend pages: Day, Week, Month and Year at the top, then the date with arrows. The days they came are blue; each visit has its time in and out.
export default function Visits() {
  const { m: id } = useLocalSearchParams<{ m: string }>();
  const ins = useSafeAreaInsets();
  const m = memberById(id as string);
  const range: Range = 'month'; // the page shows one month at a time
  const [anchor, setAnchor] = useState(sod(TODAY));
  if (!m) return null;
  const win = windowOf(range, anchor);
  const list = visitsBetween(m, win.start, win.end);
  const go = (n: number) => setAnchor(shift(range, anchor, n));
  const Calendar = ({ start, days }: { start: Date; days: number }) => {
    const lead = dow(start);
    const cells = Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, k) => k - lead);
    return (
      <View>
        <View style={{ flexDirection: 'row', marginBottom: 4 }}>
          {'MTWTFSS'.split('').map((l, i) => <Text key={i} style={{ flex: 1, textAlign: 'center', fontFamily: font.geist400, fontSize: 11, lineHeight: 16, color: c.muted }}>{l}</Text>)}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 4 }}>
          {cells.map((k, i) => {
            const inRange = k >= 0 && k < days;
            const d = addDays(start, k);
            const came = inRange && visitedOn(m, d);
            const isToday = inRange && d.getTime() === sod(TODAY).getTime();
            return (
              <View key={i} style={{ width: (100 / 7) + '%', alignItems: 'center' }}>
                {inRange ? (
                  <View accessible accessibilityLabel={fmtDay(d) + (came ? ', came' : '')} style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: came ? c.btn : 'transparent', borderWidth: isToday ? 2 : 0, borderColor: c.chipLine }}>
                    <Text style={{ fontFamily: came ? font.geist600 : font.geist400, fontSize: 14, lineHeight: 20, color: came ? c.white : d > TODAY ? c.muted : c.ink }}>{d.getDate()}</Text>
                  </View>
                ) : <View style={{ width: 38, height: 38 }} />}
              </View>
            );
          })}
        </View>
      </View>
    );
  };
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: -140, top: -150 }}><SoftGlow color="#7FA6FF" size={460} opacity={0.22} /></View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 88, paddingHorizontal: 16, paddingBottom: 60, gap: 12 }}>
        <View style={{ borderRadius: 28, backgroundColor: c.card, padding: 16, gap: 10, overflow: 'hidden' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <RoundBtn label="Earlier" disabled={!win.canPrev} onPress={() => go(-1)}><ChevronLeft size={20} color={c.ink} /></RoundBtn>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text accessibilityLiveRegion="polite" numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{range === 'month' ? MONTH_FULL[win.start.getMonth()] : win.label}</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{list.length + (list.length === 1 ? ' visit' : ' visits')}</Text>
            </View>
            <RoundBtn label="Later" disabled={!win.canNext} onPress={() => go(1)}><ChevronRight size={20} color={c.ink} /></RoundBtn>
          </View>
          {!win.current ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Back to today" onPress={() => setAnchor(sod(TODAY))} style={{ alignSelf: 'center', height: 28, borderRadius: 14, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: c.chipLine }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 18, color: c.ink }}>Today</Text>
              <ChevronsRight size={14} color={c.ink} />
            </Pressable>
          ) : null}
          <Calendar start={win.start} days={win.end.getDate()} />
          {true ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.btn }} /><Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, color: c.muted }}>Check-in</Text></View>
          ) : null}
          <CardEdge radius={28} />
        </View>

        {true ? (
          <>
            <Text accessibilityRole="header" style={{ paddingHorizontal: 6, marginTop: 6, fontFamily: font.geist500, fontSize: 13, lineHeight: 17, color: c.muted }}>{(range === 'month' ? MONTH_FULL[win.start.getMonth()] + ' history' : 'Visits').toUpperCase()}</Text>
            {list.length === 0 ? (
              <View style={{ borderRadius: 24, backgroundColor: c.card, padding: 16 }}><Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 22, color: c.muted }}>No visits in this time.</Text></View>
            ) : (
              <View style={{ borderRadius: 24, backgroundColor: c.card, paddingHorizontal: 16, paddingVertical: 4, overflow: 'hidden' }}>
                {list.map((d, i) => {
                  const t = visitTimes(m, d);
                  const out = { label: t.auto ? 'Auto check out' : 'Check out', v: t.outAt ?? 'In the gym', Icon: t.auto ? Clock : LogOut, blue: t.auto };
                  return (
                    <View key={d.getTime()} style={{ paddingVertical: 14, gap: 10, borderBottomWidth: i < list.length - 1 ? 1 : 0, borderBottomColor: c.line }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{fmtDay(d)}</Text>
                        <View accessible accessibilityLabel={t.phone ? 'Checked in with the phone' : 'Checked in at the front desk'} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
                          {t.phone ? <Smartphone size={16} color={c.ink} /> : <FingerprintPattern size={16} color={c.ink} />}
                        </View>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <View accessible accessibilityLabel={'Check in ' + t.inAt} style={{ flex: 1, gap: 2, borderRadius: 16, backgroundColor: c.surface2, paddingVertical: 10, paddingHorizontal: 12 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><LogIn size={13} color={c.muted} /><Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, color: c.muted }}>Check in</Text></View>
                          <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{t.inAt}</Text>
                        </View>
                        <View accessible accessibilityLabel={out.label + ' ' + out.v} style={{ flex: 1, gap: 2, borderRadius: 16, backgroundColor: out.blue ? c.accentFill : c.surface2, paddingVertical: 10, paddingHorizontal: 12 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><out.Icon size={13} color={out.blue ? c.accent : c.muted} /><Text style={{ fontFamily: font.geist400, fontSize: 12, lineHeight: 18, color: out.blue ? c.accent : c.muted }}>{out.label}</Text></View>
                          <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: out.blue ? c.accent : c.ink }}>{out.v}</Text>
                        </View>
                      </View>
                    </View>
                  );
                })}
                <CardEdge radius={24} />
              </View>
            )}
          </>
        ) : null}
      </ScrollView>
      <PageHeader title="Visits" sub={m.name} onBack={() => goBack('/member/' + id)} />
    </View>
  );
}
