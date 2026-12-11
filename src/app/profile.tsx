import React, { useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, ChevronRight, CircleHelp, FileText, KeyRound, LifeBuoy, LogOut, Mail, Phone, Settings2, ShieldCheck, UserPen } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { members, programs } from '@/mock/data';
import { useStore } from '@/state/store';
import { Txt } from '@/ui/primitives';
import { PageHeader } from '@/ui/Shell';
import { ProfileAvatar } from '@/ui/ProfileAvatar';
import { Logo } from '@/ui/Logo';
import { fullName, initialsOf, phoneLine, useTrainer } from '@/mock/trainerProfile';
import { ManageAccountSheet } from '@/components/ManageAccountSheet';
import { CardEdge, SoftGlow } from '@/ui/Glass';

const ROLE = 'Trainer';

function Tile({ n, label }: { n: string; label: string }) {
  return (
    <View style={{ flex: 1, minHeight: 84, borderRadius: 20, backgroundColor: c.card, padding: 14, justifyContent: 'space-between', overflow: 'hidden' }}>
      <Text style={{ fontFamily: font.geist600, fontSize: 28, lineHeight: 36, letterSpacing: -0.8, color: c.ink }}>{n}</Text>
      <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{label}</Text>
      <CardEdge radius={20} />
    </View>
  );
}

function Row({ Icon, label, value, onPress, first }: { Icon: React.ComponentType<{ size?: number; color?: string }>; label: string; value?: string; onPress?: () => void; first?: boolean }) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={value ? label + ', ' + value : label} style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: first ? 0 : 1, borderTopColor: c.line }}>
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

// a section label in small capitals, as in the member app's profile
function H({ children }: { children: string }) {
  return <Text accessibilityRole="header" style={{ marginTop: 28, marginBottom: 8, paddingHorizontal: 4, fontFamily: font.geist500, fontSize: 13, lineHeight: 17, color: c.muted }}>{children.toUpperCase()}</Text>;
}

// The trainer's own page: who they are, how much they look after, their gyms, contact details and settings.
export default function Profile() {
  const ins = useSafeAreaInsets();
  const { programId, setProgram, showToast } = useStore();
  const me = useTrainer();
  const [manage, setManage] = useState(false);
  const pt = members.filter((m) => m.pt).length;
  const gym = programs.find((p) => p.id === programId) ?? programs[0];
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: -140, top: -150 }}>
        <SoftGlow color="#7FA6FF" size={460} opacity={0.28} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 88, paddingHorizontal: 16, paddingBottom: 60 }}>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <ProfileAvatar initials={initialsOf(me)} size={96} online />
          <Text accessibilityRole="header" style={{ marginTop: 12, fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink }}>{fullName(me)}</Text>
          <Txt variant="sub">{ROLE + ' at ' + gym.gym}</Txt>
        </View>

        <View style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}>
          <Tile n={String(members.length)} label="Members" />
          <Tile n={String(pt)} label="PT members" />
        </View>

        <H>Your gyms</H>
        <View style={{ borderRadius: 28, backgroundColor: c.card, paddingHorizontal: 18, paddingVertical: 4, overflow: 'hidden' }}>
          {programs.map((p, i) => {
            const on = p.id === programId;
            return (
              <Pressable key={p.id} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={p.gym + ', ' + p.branch} onPress={() => { setProgram(p.id); showToast('Showing ' + p.gym); }} style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
                {p.logo ? <Image source={p.logo} accessibilityIgnoresInvertColors style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.dark, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.35)' }} /> : (
                  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.btn, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.white }}>{p.badge}</Text>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 22, color: c.ink }}>{p.gym}</Text>
                  <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{p.branch}</Text>
                </View>
                {on ? <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, color: c.good }}>Showing</Text> : null}
              </Pressable>
            );
          })}
          <CardEdge radius={28} />
        </View>

        <H>Contact</H>
        <View style={{ borderRadius: 28, backgroundColor: c.card, paddingHorizontal: 18, paddingVertical: 4, overflow: 'hidden' }}>
          <Row first Icon={Phone} label="Phone" value={phoneLine(me)} />
          <Row Icon={Mail} label="Email" value={me.email} />
          <CardEdge radius={28} />
        </View>

        <H>Account</H>
        <View style={{ borderRadius: 28, backgroundColor: c.card, paddingHorizontal: 18, paddingVertical: 4, overflow: 'hidden' }}>
          <Row first Icon={UserPen} label="Edit profile" onPress={() => router.push('/edit-profile')} />
          <Row Icon={KeyRound} label="Change password" onPress={() => router.push('/change-password')} />
          <Row Icon={Settings2} label="Manage account" onPress={() => setManage(true)} />
          <CardEdge radius={28} />
        </View>

        <H>Settings</H>
        <View style={{ borderRadius: 28, backgroundColor: c.card, paddingHorizontal: 18, paddingVertical: 4, overflow: 'hidden' }}>
          <Row first Icon={Bell} label="Notifications" onPress={() => showToast('Notification settings are next')} />
          <Row Icon={ShieldCheck} label="Privacy" onPress={() => showToast('Privacy is next')} />
          <Row Icon={CircleHelp} label="Help" onPress={() => showToast('Help is next')} />
          <CardEdge radius={28} />
        </View>

        <H>Support</H>
        <View style={{ borderRadius: 28, backgroundColor: c.card, paddingHorizontal: 18, paddingVertical: 4, overflow: 'hidden' }}>
          <Row first Icon={LifeBuoy} label="Contact us" onPress={() => showToast('Contact us is next')} />
          <Row Icon={FileText} label="Terms and conditions" onPress={() => showToast('Terms and conditions are next')} />
          <CardEdge radius={28} />
        </View>

        <View style={{ marginTop: 28 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Sign out" onPress={() => router.replace('/sign-in')} style={({ pressed }) => ({ height: 56, borderRadius: 28, backgroundColor: pressed ? 'rgba(255,122,112,0.2)' : 'rgba(255,122,112,0.12)', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 })}>
            <LogOut size={20} color={c.red} />
            <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.red }}>Sign out</Text>
          </Pressable>
        </View>

        {/* the footer, as in the member app: logo and version, a big quiet line, and a small credit */}
        <View style={{ marginTop: 40, gap: 14 }}>
          <View style={{ height: 27, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Logo size={27} color={c.muted} />
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 20, color: c.muted }}>YourPal+</Text>
            </View>
            <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 17, color: c.muted, opacity: 0.85 }}>v1.0</Text>
          </View>
          <View style={{ height: 2, borderTopWidth: 1.5, borderTopColor: 'rgba(154,163,178,0.45)', borderStyle: 'dashed' }} />
          <Text style={{ fontFamily: font.geist600, fontSize: 50, lineHeight: 65, letterSpacing: -2.2, color: 'rgba(255,255,255,0.13)' }}>{'your members,\nevery day.'}</Text>
          <Text style={{ paddingBottom: 18, fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>Built for trainers · Made in India</Text>
        </View>
      </ScrollView>
      <PageHeader title="Profile" />
      <ManageAccountSheet visible={manage} onClose={() => setManage(false)} />
    </View>
  );
}
