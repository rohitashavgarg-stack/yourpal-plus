import React, { useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, Bell, Check, IdCard, ChevronRight, ChevronsUpDown, CodeXml, CircleHelp, FileText, KeyRound, LifeBuoy, LogOut, Mail, MapPin, Phone, ShieldCheck, Trash2, UserPen } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { members, programs } from '@/mock/data';
import { useStore } from '@/state/store';
import { Avatar, Txt } from '@/ui/primitives';
import { Sheet, SheetScroll, SheetTitle } from '@/ui/Overlays';
import { PageHeader } from '@/ui/Shell';
import { ProfileAvatar } from '@/ui/ProfileAvatar';
import { Logo } from '@/ui/Logo';
import { CardEdge, SoftGlow } from '@/ui/Glass';

const TRAINER = { name: 'Vikram Rathore', initials: 'VR', role: 'Trainer', phone: '+91 98765 43210', email: 'vikram@sarvika.fit' };

function Row({ Icon, label, value, onPress, first, warn }: { Icon: React.ComponentType<{ size?: number; color?: string }>; label: string; value?: string; onPress?: () => void; first?: boolean; warn?: boolean }) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={value ? label + ', ' + value : label} style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: first ? 0 : 1, borderTopColor: c.line }}>
      <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={18} color={warn ? c.amber : c.ink} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 22, color: warn ? c.amber : c.ink }}>{label}</Text>
        {value ? <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{value}</Text> : null}
      </View>
      {onPress ? <ChevronRight size={18} color={c.muted} /> : null}
    </Pressable>
  );
}

// a section label in small capitals, as in the member app's profile
function H({ children }: { children: string }) {
  return <Text accessibilityRole="header" style={{ marginTop: 24, marginBottom: 8, paddingHorizontal: 4, fontFamily: font.geist500, fontSize: 13, lineHeight: 17, color: c.muted }}>{children.toUpperCase()}</Text>;
}

// The trainer's own page: who they are, how much they look after, their gyms, contact details and settings.
export default function Profile() {
  const ins = useSafeAreaInsets();
  const { programId, setProgram, showToast, role } = useStore();
  const [gyms, setGyms] = useState(false);
  const pt = members.filter((m) => m.pt).length;
  const gym = programs.find((p) => p.id === programId) ?? programs[0];
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: -140, top: -150 }}>
        <SoftGlow color="#7FA6FF" size={460} opacity={0.28} />
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 88, paddingHorizontal: 16, paddingBottom: 60 }}>
        <View style={{ alignItems: 'center' }}>
          <ProfileAvatar initials={TRAINER.initials} size={72} squircle />
          <Text accessibilityRole="header" style={{ marginTop: 12, fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink }}>{TRAINER.name}</Text>
          <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>{(role === 'Head trainer' ? 'Head trainer' : TRAINER.role) + ' at ' + gym.gym}</Text>
          <View accessible accessibilityLabel={members.length + ' members, ' + pt + ' with PT'} style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ flexDirection: 'row' }}>
              {members.slice(0, 3).map((m, i) => (
                <View key={m.id} style={{ marginLeft: i ? -12 : 0, borderRadius: 20, borderWidth: 2, borderColor: c.bg }}>
                  <Avatar name={m.name} size={34} />
                </View>
              ))}
            </View>
            <View>
              <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.ink }}>{members.length + ' members'}</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{pt + ' with PT'}</Text>
            </View>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Edit profile" onPress={() => router.push('/profile/edit' as never)} style={({ pressed }) => ({ marginTop: 16, alignSelf: 'stretch', height: 48, borderRadius: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: c.line, backgroundColor: pressed ? c.surface2 : 'transparent' })}>
            <UserPen size={18} color={c.ink} />
            <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 22, color: c.ink }}>Edit profile</Text>
          </Pressable>
        </View>

        <H>Your gym</H>
        <Pressable accessibilityRole="button" accessibilityLabel={'Gym, ' + gym.gym + ', ' + gym.branch + ', change'} onPress={() => setGyms(true)} style={({ pressed }) => ({ marginTop: 0, minHeight: 112, borderRadius: 32, backgroundColor: c.white, paddingLeft: 20, paddingRight: 24, paddingVertical: 20, flexDirection: 'row', alignItems: 'center', gap: 16, opacity: pressed ? 0.9 : 1 })}>
          <View style={{ width: 72, height: 72, borderRadius: 22, padding: 4, backgroundColor: '#EEF1F7', borderWidth: 1, borderColor: 'rgba(14,17,22,0.08)' }}>
            <View style={{ flex: 1, borderRadius: 18, overflow: 'hidden', backgroundColor: c.dark, alignItems: 'center', justifyContent: 'center' }}>
              {gym.logo ? <Image source={gym.logo} accessibilityIgnoresInvertColors resizeMode="cover" style={{ width: 64, height: 64 }} /> : (
                <Text style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 26, color: c.white }}>{gym.badge}</Text>
              )}
            </View>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 26, lineHeight: 34, letterSpacing: -0.8, color: c.dark }}>{gym.gym}</Text>
            <View style={{ marginTop: 2, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <MapPin size={14} color={c.btn} />
              <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.dark, opacity: 0.6 }}>{gym.branch}</Text>
            </View>
          </View>
          <ChevronsUpDown size={24} color={c.dark} />
        </Pressable>

        {role === 'Head trainer' ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Manage clients, assign clients to trainers" onPress={() => router.push('/manage-clients' as never)} style={({ pressed }) => ({ marginTop: 12, marginBottom: 0, minHeight: 104, borderRadius: 32, backgroundColor: c.bg, paddingLeft: 24, paddingRight: 20, flexDirection: 'row', alignItems: 'center', gap: 14, overflow: 'hidden', opacity: pressed ? 0.85 : 1 })}>
            <LinearGradient pointerEvents="none" colors={['#1A3FA6', '#142B6E', c.bg]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 26, lineHeight: 34, letterSpacing: -0.8, color: c.white }}>Manage clients</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: 'rgba(255,255,255,0.65)' }}>Assign clients to trainers</Text>
            </View>
            <View style={{ width: 52, height: 36, borderRadius: 18, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' }}><ArrowRight size={18} color={c.dark} /></View>
            <CardEdge radius={32} from="#FFFFFF" to="#FFFFFF" fromOpacity={0.28} toOpacity={0.08} width={1} />
          </Pressable>
        ) : null}

        <H>Account</H>
        <View style={{ borderRadius: 28, backgroundColor: c.card, paddingHorizontal: 18, paddingVertical: 4, overflow: 'hidden' }}>
          <Row first Icon={IdCard} label="Your details" onPress={() => router.push('/profile/details' as never)} />
          <Row Icon={KeyRound} label="Change password" onPress={() => router.push('/profile/password' as never)} />
          <Row Icon={Bell} label="Notifications" onPress={() => router.push('/profile/notifications' as never)} />
          <Row warn Icon={Trash2} label="Delete account" onPress={() => router.push('/profile/delete' as never)} />
          <CardEdge radius={28} />
        </View>

        <H>Help and legal</H>
        <View style={{ borderRadius: 28, backgroundColor: c.card, paddingHorizontal: 18, paddingVertical: 4, overflow: 'hidden' }}>
          <Row first Icon={CircleHelp} label="Help" onPress={() => router.push('/profile/help' as never)} />
          <Row Icon={LifeBuoy} label="Contact us" onPress={() => router.push('/profile/contact' as never)} />
          <Row Icon={ShieldCheck} label="Privacy policy" onPress={() => router.push('/profile/privacy' as never)} />
          <Row Icon={FileText} label="Terms and conditions" onPress={() => router.push('/profile/terms' as never)} />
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
              <Logo size={27} color={c.white} />
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 20, color: c.white }}>YourPal+</Text>
            </View>
            <View accessible accessibilityLabel="Version 1.01, build 238" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <CodeXml size={14} color={c.white} />
              <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 17, color: c.white }}>version 1.01 (238)</Text>
            </View>
          </View>
          <View style={{ height: 2, borderTopWidth: 1.5, borderTopColor: 'rgba(154,163,178,0.45)', borderStyle: 'dashed' }} />
          <Text style={{ fontFamily: font.geist600, fontSize: 50, lineHeight: 65, letterSpacing: -2.2, color: 'rgba(255,255,255,0.13)' }}>{'your members,\nevery day.'}</Text>
          <Text style={{ paddingBottom: 18, fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>Built for trainers · Made in India</Text>
        </View>
      </ScrollView>
      <PageHeader title="Profile" />
      <Sheet visible={gyms} onClose={() => setGyms(false)}>
        <SheetTitle title="Your gyms" onClose={() => setGyms(false)} />
        <SheetScroll>
          {programs.map((p) => {
            const on = p.id === programId;
            return (
              <Pressable key={p.id} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={p.gym + ', ' + p.branch} onPress={() => { setProgram(p.id); setGyms(false); if (!on) showToast('Showing ' + p.gym); }} style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                {p.logo ? <Image source={p.logo} accessibilityIgnoresInvertColors style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.dark, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.35)' }} /> : (
                  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.btn, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.white }}>{p.badge}</Text>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: font.geist500, fontSize: 16, lineHeight: 22, color: c.ink }}>{p.gym}</Text>
                  <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{p.branch}</Text>
                </View>
                {on ? <Check size={20} color={c.good} /> : <View style={{ width: 20 }} />}
              </Pressable>
            );
          })}
        </SheetScroll>
      </Sheet>
    </View>
  );
}
