import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, CalendarClock, ChevronRight, CircleHelp, LogOut, Mail, Phone, ShieldCheck } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { members, programs } from '@/mock/data';
import { useStore } from '@/state/store';
import { Txt } from '@/ui/primitives';
import { PageHeader } from '@/ui/Shell';
import { ProfileAvatar } from '@/ui/ProfileAvatar';
import { CardEdge, SoftGlow } from '@/ui/Glass';

const TRAINER = { name: 'Vikram Rathore', initials: 'VR', role: 'Trainer', phone: '+91 98765 43210', email: 'vikram@sarvika.fit', years: 8, skills: ['Strength', 'Fat loss', 'Mobility', 'Nutrition'] };

function Tile({ n, label }: { n: string; label: string }) {
  return (
    <View style={{ flex: 1, minHeight: 84, borderRadius: 20, backgroundColor: c.card, padding: 14, justifyContent: 'space-between', overflow: 'hidden' }}>
      <Text style={{ fontFamily: font.geist600, fontSize: 28, lineHeight: 36, letterSpacing: -0.8, color: c.ink }}>{n}</Text>
      <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{label}</Text>
      <CardEdge radius={20} />
    </View>
  );
}

function Row({ Icon, label, value, onPress }: { Icon: React.ComponentType<{ size?: number; color?: string }>; label: string; value?: string; onPress?: () => void }) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={value ? label + ', ' + value : label} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={18} color={c.ink} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 22, color: c.ink }}>{label}</Text>
        {value ? <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{value}</Text> : null}
      </View>
      {onPress ? <ChevronRight size={18} color={c.muted} /> : null}
    </Pressable>
  );
}

function H({ children }: { children: string }) {
  return <Text accessibilityRole="header" style={{ marginTop: 24, marginBottom: 12, fontFamily: font.geist600, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: c.ink }}>{children}</Text>;
}

// The trainer's own page: who they are, how much they look after, their gyms, contact details and settings.
export default function Profile() {
  const ins = useSafeAreaInsets();
  const { programId, setProgram, showToast } = useStore();
  const pt = members.filter((m) => m.pt).length;
  const gym = programs.find((p) => p.id === programId) ?? programs[0];
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: -140, top: -150 }}>
        <SoftGlow color="#7FA6FF" size={460} opacity={0.28} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 88, paddingHorizontal: 16, paddingBottom: 60 }}>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <ProfileAvatar initials={TRAINER.initials} size={96} online />
          <Text accessibilityRole="header" style={{ marginTop: 12, fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink }}>{TRAINER.name}</Text>
          <Txt variant="sub">{TRAINER.role + ' at ' + gym.gym}</Txt>
        </View>

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}>
          <Tile n={String(members.length)} label="Members" />
          <Tile n={String(pt)} label="PT members" />
          <Tile n={String(TRAINER.years)} label="Years coaching" />
        </View>

        <H>Skills</H>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {TRAINER.skills.map((s) => (
            <View key={s} style={{ height: 36, borderRadius: 18, paddingHorizontal: 14, backgroundColor: c.surface2, justifyContent: 'center' }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.ink }}>{s}</Text>
            </View>
          ))}
        </View>

        <H>Your gyms</H>
        <View style={{ borderRadius: 24, backgroundColor: c.card, paddingHorizontal: 16, overflow: 'hidden' }}>
          {programs.map((p, i) => {
            const on = p.id === programId;
            return (
              <Pressable key={p.id} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={p.gym + ', ' + p.branch} onPress={() => { setProgram(p.id); showToast('Showing ' + p.gym); }} style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.btn, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.white }}>{p.badge}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 22, color: c.ink }}>{p.gym}</Text>
                  <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{p.branch}</Text>
                </View>
                {on ? <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, color: c.good }}>Showing</Text> : null}
              </Pressable>
            );
          })}
          <CardEdge radius={24} />
        </View>

        <H>Contact</H>
        <View style={{ borderRadius: 24, backgroundColor: c.card, paddingHorizontal: 16, overflow: 'hidden' }}>
          <Row Icon={Phone} label="Phone" value={TRAINER.phone} />
          <Row Icon={Mail} label="Email" value={TRAINER.email} />
          <CardEdge radius={24} />
        </View>

        <H>Settings</H>
        <View style={{ borderRadius: 24, backgroundColor: c.card, paddingHorizontal: 16, overflow: 'hidden' }}>
          <Row Icon={Bell} label="Notifications" onPress={() => showToast('Notification settings are next')} />
          <Row Icon={CalendarClock} label="Availability" value="Mon to Sat, 6 am to 9 pm" onPress={() => showToast('Availability is next')} />
          <Row Icon={ShieldCheck} label="Privacy" onPress={() => showToast('Privacy is next')} />
          <Row Icon={CircleHelp} label="Help" onPress={() => showToast('Help is next')} />
          <CardEdge radius={24} />
        </View>

        <View style={{ marginTop: 24 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Sign out" onPress={() => router.replace('/sign-in')} style={({ pressed }) => ({ height: 56, borderRadius: 28, backgroundColor: pressed ? 'rgba(255,122,112,0.2)' : 'rgba(255,122,112,0.12)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 })}>
            <LogOut size={20} color={c.red} />
            <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.red }}>Sign out</Text>
          </Pressable>
        </View>
      </ScrollView>
      <PageHeader title="Profile" />
    </View>
  );
}
