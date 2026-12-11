import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Briefcase, Calendar, Camera, Check, ChevronDown, Lock, MapPin, User } from 'lucide-react-native';
import { c, font, fontSizes, radii } from '@/theme/tokens';
import { COUNTRIES, INDIA, flagUri, isValidNumber } from '@/mock/countries';
import { BIO_MAX, GENDERS, LANGUAGES, SPECIALITIES, STATES, TrainerProfile, completeness, fullName, initialsOf, saveTrainer, useTrainer } from '@/mock/trainerProfile';
import { useStore } from '@/state/store';
import { Button } from '@/ui/primitives';
import { Field, FieldBox, NoteField } from '@/ui/Field';
import { CardEdge } from '@/ui/Glass';
import { ProfileAvatar } from '@/ui/ProfileAvatar';
import { Sheet, SheetScroll, SheetTitle } from '@/ui/Overlays';
import { BottomAction, Glow, PageHeader } from '@/ui/Shell';
import { goBack } from '@/ui/nav';
import { Chips } from '@/components/PlanFormParts';
import { FieldLabel, SelectField } from '@/components/SelectField';
import { GenderChips } from '@/components/GenderChips';

// Edit profile: the trainer's photo, personal details, professional details and address, on one page with a Save button that stays at the bottom.
// The username and the email are set by the gym, so they are shown locked. Save is on once something changed and every required field is right.

const digits = (v: string) => v.replace(/\D/g, '');
// 05012000 -> 05/01/2000, as the trainer types
const dobMask = (v: string) => {
  const d = digits(v).slice(0, 8);
  return d.length > 4 ? d.slice(0, 2) + '/' + d.slice(2, 4) + '/' + d.slice(4) : d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d;
};
const dobOk = (v: string) => {
  if (!v) return true;
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v);
  if (!m) return false;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(y, mo - 1, d);
  return t.getFullYear() === y && t.getMonth() === mo - 1 && t.getDate() === d && t.getTime() < Date.now() && y > 1920;
};

function Card({ Icon, title, children }: { Icon: typeof User; title: string; children: React.ReactNode }) {
  return (
    <View style={{ borderRadius: radii.xl, backgroundColor: c.card, padding: 18, gap: 18, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: radii.sm, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={20} color={c.accent} />
        </View>
        <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: fontSizes.lg, lineHeight: 24, color: c.ink }}>{title}</Text>
      </View>
      {children}
      <CardEdge radius={radii.xl} />
    </View>
  );
}

// a field the gym fixes: the value is dimmed, with a lock, and a line under it
function Locked({ label, value }: { label: string; value: string }) {
  return (
    <View>
      <FieldLabel>{label}</FieldLabel>
      <Field solid round editable={false} value={value} accessibilityLabel={label + ', cannot be changed'} style={{ color: c.muted }} trailing={<Lock size={18} color={c.muted} />} />
      <Text style={{ marginTop: 6, marginLeft: 6, fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>Can't be changed</Text>
    </View>
  );
}

function Flag({ iso, size = 24 }: { iso: string; size?: number }) {
  return <Image source={{ uri: flagUri(iso) }} accessibilityIgnoresInvertColors style={{ width: size, height: size * 0.7, borderRadius: 3, backgroundColor: c.surface3 }} />;
}

export default function EditProfile() {
  const ins = useSafeAreaInsets();
  const { showToast } = useStore();
  const saved = useTrainer();
  const [d, setD] = useState<TrainerProfile>(saved);
  const [codeOpen, setCodeOpen] = useState(false);
  const set = <K extends keyof TrainerProfile>(k: K, v: TrainerProfile[K]) => setD((p) => ({ ...p, [k]: v }));

  const country = COUNTRIES.find((k) => k.iso === d.phoneIso) ?? INDIA;
  const states = STATES[d.country];
  const dirty = useMemo(() => JSON.stringify(d) !== JSON.stringify(saved), [d, saved]);
  const phoneOk = isValidNumber(country, d.phone);
  const dobGood = dobOk(d.dob);
  const pinOk = !d.pin || d.pin.length >= 4;
  const valid = d.firstName.trim().length > 0 && d.lastName.trim().length > 0 && phoneOk && dobGood && pinOk;
  const prog = completeness(d);
  const top = Math.max(ins.top, 0) + 8 + 56 + 12;

  const pickPhoto = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      const res = perm.granted ? await ImagePicker.launchCameraAsync({ quality: 0.7, allowsEditing: true, aspect: [1, 1] }) : await ImagePicker.launchImageLibraryAsync({ quality: 0.7, allowsEditing: true, aspect: [1, 1] });
      if (!res.canceled && res.assets[0]) set('photo', res.assets[0].uri);
    } catch {
      showToast('The camera could not open');
    }
  };
  const save = () => {
    saveTrainer({ ...d, firstName: d.firstName.trim(), lastName: d.lastName.trim() });
    showToast('Profile updated');
    goBack('/profile');
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Glow k="members" />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top + 8, paddingHorizontal: 16, paddingBottom: 160, gap: 16 }}>
        <View style={{ alignItems: 'center', gap: 4 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={d.photo ? 'Change your profile photo' : 'Add your profile photo'} onPress={pickPhoto} style={{ width: 104, height: 104, alignItems: 'center', justifyContent: 'center' }}>
            {d.photo ? <Image source={{ uri: d.photo }} accessibilityIgnoresInvertColors style={{ width: 96, height: 96, borderRadius: 48 }} /> : <ProfileAvatar initials={initialsOf(d)} size={96} />}
            <View style={{ position: 'absolute', right: 2, bottom: 2, width: 34, height: 34, borderRadius: 17, backgroundColor: c.btn, borderWidth: 3, borderColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
              <Camera size={16} color={c.white} />
            </View>
          </Pressable>
          <Text accessibilityRole="header" style={{ marginTop: 8, fontFamily: font.geist400, fontSize: 26, lineHeight: 34, letterSpacing: -1, color: c.ink }}>{fullName(d) || 'Your name'}</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: fontSizes.md, lineHeight: 20, color: c.muted }}>{d.email}</Text>
        </View>

        <View accessible accessibilityLabel={'Profile ' + prog.percent + ' percent complete' + (prog.next ? '. Next: ' + prog.next : '')} style={{ borderRadius: radii.card, backgroundColor: c.card, padding: 16, gap: 10, overflow: 'hidden' }}>
          <Text style={{ fontFamily: font.geist600, fontSize: fontSizes.base, lineHeight: 21, color: c.accent }}>{prog.percent === 100 ? 'Profile complete' : 'Profile ' + prog.percent + '% complete'}</Text>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: c.track, overflow: 'hidden' }}>
            <View style={{ width: prog.percent + '%', height: 8, borderRadius: 4, backgroundColor: c.btn }} />
          </View>
          {prog.next ? <Text style={{ fontFamily: font.geist400, fontSize: fontSizes.sm, lineHeight: 19, color: c.muted }}>{'Next: ' + prog.next}</Text> : null}
          <CardEdge radius={radii.card} />
        </View>

        <Card Icon={User} title="Personal details">
          <Locked label="Username" value={d.username} />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <FieldLabel required>First name</FieldLabel>
              <Field solid round value={d.firstName} onChangeText={(v) => set('firstName', v.replace(/[^\p{L} .'-]/gu, '').slice(0, 30))} accessibilityLabel="First name" autoCapitalize="words" />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <FieldLabel required>Last name</FieldLabel>
              <Field solid round value={d.lastName} onChangeText={(v) => set('lastName', v.replace(/[^\p{L} .'-]/gu, '').slice(0, 30))} accessibilityLabel="Last name" autoCapitalize="words" />
            </View>
          </View>
          <Locked label="Email" value={d.email} />
          <View>
            <FieldLabel required>Mobile</FieldLabel>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable accessibilityRole="button" accessibilityLabel={'Country code, ' + country.name + ' ' + country.code} onPress={() => setCodeOpen(true)}>
                <FieldBox solid style={{ borderRadius: radii.xl, height: 56 }}>
                  <Flag iso={country.iso} />
                  <Text style={{ fontFamily: font.geist500, fontSize: fontSizes.basePlus, color: c.ink }}>{country.code}</Text>
                  <ChevronDown size={16} color={c.muted} />
                </FieldBox>
              </Pressable>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Field solid round error={!!d.phone && !phoneOk} value={d.phone} onChangeText={(v) => set('phone', digits(v).slice(0, country.max))} keyboardType="number-pad" accessibilityLabel="Mobile number" />
              </View>
            </View>
            {d.phone && !phoneOk ? <Text style={{ marginTop: 6, marginLeft: 6, fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.amber }}>{'Enter ' + country.min + ' digits'}</Text> : null}
          </View>
          <View>
            <FieldLabel>Gender</FieldLabel>
            <GenderChips items={GENDERS} value={d.gender} onChange={(v) => set('gender', v)} />
          </View>
          <View>
            <FieldLabel>Date of birth</FieldLabel>
            <Field solid round error={!dobGood} value={d.dob} onChangeText={(v) => set('dob', dobMask(v))} keyboardType="number-pad" placeholder="DD/MM/YYYY" accessibilityLabel="Date of birth, day, month, year" trailing={<Calendar size={20} color={c.muted} />} />
            {!dobGood ? <Text style={{ marginTop: 6, marginLeft: 6, fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.amber }}>Enter a past date as DD/MM/YYYY</Text> : null}
          </View>
        </Card>

        <Card Icon={Briefcase} title="Professional details">
          <View>
            <FieldLabel>Speciality</FieldLabel>
            <SelectField label="Speciality" value={d.speciality} options={SPECIALITIES} onChange={(v) => set('speciality', v)} />
          </View>
          <View>
            <FieldLabel>Experience</FieldLabel>
            <Field solid round value={d.experience} onChangeText={(v) => set('experience', digits(v).slice(0, 2))} keyboardType="number-pad" placeholder="e.g. 5" accessibilityLabel="Experience in years" trailing={<Text style={{ fontFamily: font.geist500, fontSize: fontSizes.base, color: c.muted }}>years</Text>} />
          </View>
          <View>
            <FieldLabel>Preferred language</FieldLabel>
            <Chips items={LANGUAGES} on={d.languages} onPick={(v) => set('languages', d.languages.includes(v) ? d.languages.filter((x) => x !== v) : [...d.languages, v])} />
          </View>
          <View>
            <FieldLabel>Professional bio</FieldLabel>
            <NoteField value={d.bio} onChangeText={(v) => set('bio', v)} placeholder="Your professional bio" accessibilityLabel="Professional bio" maxLength={BIO_MAX} />
          </View>
          <View>
            <FieldLabel>Highest qualification</FieldLabel>
            <Field solid round value={d.qualification} onChangeText={(v) => set('qualification', v.slice(0, 80))} accessibilityLabel="Highest qualification" />
          </View>
          <View>
            <FieldLabel>Registration no.</FieldLabel>
            <Field solid round value={d.registration} onChangeText={(v) => set('registration', v.slice(0, 40))} autoCapitalize="characters" accessibilityLabel="Registration number" />
          </View>
        </Card>

        <Card Icon={MapPin} title="Address">
          <View>
            <FieldLabel>Address</FieldLabel>
            <NoteField value={d.address} onChangeText={(v) => set('address', v)} placeholder="Enter your current address" accessibilityLabel="Address" maxLength={200} minHeight={96} />
          </View>
          <View>
            <FieldLabel>Country</FieldLabel>
            <SelectField label="Country" value={d.country} options={COUNTRIES.map((k) => k.name)} onChange={(v) => setD((p) => ({ ...p, country: v, state: '' }))} />
          </View>
          <View>
            <FieldLabel>State</FieldLabel>
            {states ? (
              <SelectField label="State" value={d.state} options={states} onChange={(v) => set('state', v)} />
            ) : d.country ? (
              <Field solid round value={d.state} onChangeText={(v) => set('state', v.slice(0, 40))} accessibilityLabel="State or region" />
            ) : (
              <SelectField label="State" value="" options={[]} onChange={() => {}} disabled />
            )}
            {!d.country ? <Text style={{ marginTop: 6, marginLeft: 6, fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>Please select country first</Text> : null}
          </View>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <FieldLabel>City</FieldLabel>
              <Field solid round value={d.city} onChangeText={(v) => set('city', v.slice(0, 40))} accessibilityLabel="City" autoCapitalize="words" />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <FieldLabel>Pin</FieldLabel>
              <Field solid round error={!pinOk} value={d.pin} onChangeText={(v) => set('pin', digits(v).slice(0, 10))} keyboardType="number-pad" accessibilityLabel="Pin code" />
            </View>
          </View>
        </Card>
      </ScrollView>

      <PageHeader title="Edit profile" />
      <BottomAction>
        <Button label="Save" onPress={save} disabled={!dirty || !valid} />
      </BottomAction>

      <Sheet visible={codeOpen} onClose={() => setCodeOpen(false)}>
        <SheetTitle title="Country code" onClose={() => setCodeOpen(false)} />
        <SheetScroll>
          {COUNTRIES.map((k) => {
            const on = k.iso === d.phoneIso;
            return (
              <Pressable key={k.name} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={k.name + ' ' + k.code} onPress={() => { setD((p) => ({ ...p, phoneIso: k.iso, phone: p.phone.slice(0, k.max) })); setCodeOpen(false); }} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Flag iso={k.iso} size={32} />
                <Text style={{ flex: 1, fontFamily: font.geist500, fontSize: fontSizes.basePlus, lineHeight: 22, color: c.ink }}>{k.name}</Text>
                <Text style={{ fontFamily: font.geist500, fontSize: fontSizes.base, lineHeight: 21, color: c.muted }}>{k.code}</Text>
                {on ? <Check size={18} color={c.accent} /> : <View style={{ width: 18 }} />}
              </Pressable>
            );
          })}
        </SheetScroll>
      </Sheet>
    </View>
  );
}
