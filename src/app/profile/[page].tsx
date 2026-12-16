import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, CalendarClock, Camera, Check, ChevronDown, ChevronRight, Download, Mail, MessageCircle, Phone, Trash2 } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { programs } from '@/mock/data';
import { useStore } from '@/state/store';
import { Button } from '@/ui/primitives';
import { Field, FieldBox, NoteField } from '@/ui/Field';
import { Segmented } from '@/ui/Segmented';
import { Sheet, SheetScroll, SheetTitle } from '@/ui/Overlays';
import { COUNTRIES, Country, INDIA, flagUri } from '@/mock/countries';
import { BottomAction, PageHeader } from '@/ui/Shell';
import { ProfileAvatar } from '@/ui/ProfileAvatar';
import { useProfilePhotoItems } from '@/components/profilePhotoMenu';
import { ContextMenu } from '@/ui/ContextMenu';
import { NativeMenu, hasNativeMenu } from '@/ui/NativeMenu';
import { CardEdge, SoftGlow } from '@/ui/Glass';
import { haptic } from '@/ui/haptic';
import { goBack } from '@/ui/nav';

// The pages behind the rows on the trainer's profile: Edit profile, Change password, Manage account, Notifications, Privacy, Help, Contact us and Terms.
// One route, /profile/<page>. Values are kept on the page for the demo; saving shows a toast and goes back.

const TRAINER = { name: 'Vikram Rathore', initials: 'VR', role: 'Trainer', phone: '+91 98765 43210', email: 'vikram@sarvika.fit' };

const TITLES: Record<string, { title: string; sub?: string }> = {
  edit: { title: 'Edit profile', sub: 'Members see this on your profile' },
  password: { title: 'Change password' },
  account: { title: 'Manage account' },
  delete: { title: 'Delete account' },
  details: { title: 'Your details', sub: 'What members see on your profile' },
  notifications: { title: 'Notifications', sub: 'Choose what reaches you' },
  privacy: { title: 'Privacy policy' },
  help: { title: 'Help', sub: 'Answers to common questions' },
  contact: { title: 'Contact us', sub: 'We reply within a working day' },
  terms: { title: 'Terms and conditions', sub: 'Last updated 1 October 2026' },
};

const H = ({ children }: { children: string }) => (
  <Text accessibilityRole="header" style={{ marginTop: 28, marginBottom: 8, paddingHorizontal: 4, fontFamily: font.geist500, fontSize: 13, lineHeight: 17, color: c.muted }}>{children.toUpperCase()}</Text>
);

const Label = ({ children }: { children: string }) => (
  <Text style={{ marginBottom: 8, marginLeft: 4, fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>{children}</Text>
);

const Group = ({ children }: { children: React.ReactNode }) => (
  <View style={{ borderRadius: 28, backgroundColor: c.card, paddingHorizontal: 18, paddingVertical: 4, overflow: 'hidden' }}>
    {children}
    <CardEdge radius={28} />
  </View>
);

const Body = ({ children }: { children: React.ReactNode }) => (
  <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.muted }}>{children}</Text>
);

// a switch: blue when on, a plain slide with no bounce
function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  const x = useSharedValue(on ? 1 : 0);
  useEffect(() => { x.value = withTiming(on ? 1 : 0, { duration: 160 }); }, [on, x]);
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * 20 }] }));
  const track = useAnimatedStyle(() => ({ backgroundColor: on ? c.btn : c.surface3 }));
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: on }} hitSlop={8} onPress={() => { haptic.pick(); onChange(!on); }} style={{ width: 52, height: 32, justifyContent: 'center' }}>
      <Animated.View style={[{ width: 52, height: 32, borderRadius: 16 }, track]} />
      <Animated.View style={[{ position: 'absolute', left: 3, top: 3, width: 26, height: 26, borderRadius: 13, backgroundColor: c.white }, knob]} />
    </Pressable>
  );
}

function SwitchRow({ label, sub, on, onChange, first }: { label: string; sub?: string; on: boolean; onChange: (v: boolean) => void; first?: boolean }) {
  return (
    <View style={{ minHeight: 64, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: first ? 0 : 1, borderTopColor: c.line }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 22, color: c.ink }}>{label}</Text>
        {sub ? <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{sub}</Text> : null}
      </View>
      <Toggle on={on} onChange={onChange} label={label} />
    </View>
  );
}

function ActionRow({ Icon, label, sub, onPress, first, danger }: { Icon: React.ComponentType<{ size?: number; color?: string }>; label: string; sub?: string; onPress: () => void; first?: boolean; danger?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={sub ? label + ', ' + sub : label} onPress={onPress} style={{ minHeight: 64, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: first ? 0 : 1, borderTopColor: c.line }}>
      <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={18} color={danger ? c.red : c.ink} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 22, color: danger ? c.red : c.ink }}>{label}</Text>
        {sub ? <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{sub}</Text> : null}
      </View>
      <ChevronRight size={18} color={c.muted} />
    </Pressable>
  );
}

function InfoRow({ label, value, first }: { label: string; value: string; first?: boolean }) {
  return (
    <View accessible accessibilityLabel={label + ', ' + value} style={{ minHeight: 56, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderTopWidth: first ? 0 : 1, borderTopColor: c.line }}>
      <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 22, color: c.muted }}>{label}</Text>
      <Text style={{ flexShrink: 1, textAlign: 'right', fontFamily: font.geist500, fontSize: 15, lineHeight: 22, color: c.ink }}>{value}</Text>
    </View>
  );
}

// ---------- the pages ----------

// a titled card that holds one group of fields
const Sec = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <View style={{ gap: 12 }}>
    <Text accessibilityRole="header" style={{ paddingHorizontal: 6, fontFamily: font.geist500, fontSize: 13, lineHeight: 17, color: c.muted }}>{title.toUpperCase()}</Text>
    <View style={{ borderRadius: 28, backgroundColor: c.card, padding: 16, gap: 20, overflow: 'hidden' }}>
      {children}
      <CardEdge radius={28} />
    </View>
  </View>
);

const LANGS = ['English', 'Hindi', 'Marathi', 'Gujarati', 'Punjabi', 'Bengali', 'Tamil', 'Telugu', 'Kannada', 'Malayalam'];
const START = { name: TRAINER.name, country: 'India', phone: '9876543210', email: TRAINER.email, gender: 'Male', dob: '14/03/1992', years: '10', langs: 'English,Hindi', qual: 'B.Sc. Sports Science, ACE Certified Personal Trainer', about: 'Strength and fat loss coach. Ten years on the gym floor.' };

function Flag({ iso, size = 24 }: { iso: string; size?: number }) {
  return <Image accessibilityIgnoresInvertColors source={{ uri: flagUri(iso) }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.surface2 }} />;
}

// 14/03/1992: digits only, the slashes are put in as you type
const fmtDob = (t: string) => { const d = t.replace(/\D/g, '').slice(0, 8); return d.length > 4 ? d.slice(0, 2) + '/' + d.slice(2, 4) + '/' + d.slice(4) : d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; };
const ageOf = (dob: string) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dob);
  if (!m) return null;
  const dd = +m[1], mm = +m[2], yy = +m[3];
  const dt = new Date(yy, mm - 1, dd);
  if (dt.getFullYear() !== yy || dt.getMonth() !== mm - 1 || dt.getDate() !== dd) return null;
  const now = new Date(2026, 10, 24);
  let age = now.getFullYear() - yy;
  if (now.getMonth() < mm - 1 || (now.getMonth() === mm - 1 && now.getDate() < dd)) age -= 1;
  return age;
};

function EditProfile({ onDirty, onSave }: { onDirty: (d: boolean) => void; onSave: (fn: () => void) => void }) {
  const { showToast } = useStore();
  const [name, setName] = useState(START.name);
  const [country, setCountry] = useState<Country>(COUNTRIES.find((k) => k.name === START.country) ?? INDIA);
  const [picker, setPicker] = useState(false);
  const [phone, setPhone] = useState(START.phone);
  const [email, setEmail] = useState(START.email);
  const [gender, setGender] = useState(START.gender);
  const [dob, setDob] = useState(START.dob);
  const [years, setYears] = useState(START.years);
  const [langs, setLangs] = useState<string[]>(START.langs.split(','));
  const [qual, setQual] = useState(START.qual);
  const [about, setAbout] = useState(START.about);
  const [photoMenu, setPhotoMenu] = useState(false);
  const photoItems = useProfilePhotoItems(() => setPhotoMenu(false));
  const age = ageOf(dob);
  const dobOk = age !== null && age >= 18 && age < 90;
  const dirty = name !== START.name || country.name !== START.country || phone !== START.phone || email !== START.email || gender !== START.gender || dob !== START.dob || years !== START.years || langs.join(',') !== START.langs || qual !== START.qual || about !== START.about;
  const phoneOk = country.name === INDIA.name ? /^[6-9]\d{9}$/.test(phone) : phone.length >= country.min && phone.length <= country.max;
  const ok = name.trim().length > 1 && /\S+@\S+\.\S+/.test(email) && phoneOk && dobOk && langs.length > 0;
  useEffect(() => { onDirty(dirty && ok); }, [dirty, ok, onDirty]);
  useEffect(() => { onSave(() => { Object.assign(START, { name, country: country.name, phone, email, gender, dob, years, langs: langs.join(','), qual, about }); showToast('Profile saved'); goBack('/profile'); }); }, [onSave, showToast, name, country, phone, email, gender, dob, years, langs, qual, about]);
  const toggle = (l: string) => { haptic.pick(); setLangs((o) => (o.includes(l) ? o.filter((x) => x !== l) : [...o, l])); };
  return (
    <View style={{ gap: 20 }}>
      <View style={{ alignItems: 'center', zIndex: 5 }}>
        <View style={{ width: 96, height: 96 }}>
          <ProfileAvatar initials={TRAINER.initials} size={96} />
          <View style={{ position: 'absolute', right: -8, bottom: -8, width: 44, height: 44 }}>
            {hasNativeMenu ? (
              <NativeMenu items={photoItems} width={44} height={44}>
                <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.white, borderWidth: 3, borderColor: c.bg, alignItems: 'center', justifyContent: 'center' }}><Camera size={20} color={c.dark} strokeWidth={2} /></View>
              </NativeMenu>
            ) : (
              <Pressable accessibilityRole="button" accessibilityLabel="Change photo" accessibilityState={{ expanded: photoMenu }} hitSlop={4} onPress={() => { haptic.open(); setPhotoMenu((o) => !o); }} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.white, borderWidth: 3, borderColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
                <Camera size={20} color={c.dark} strokeWidth={2} />
              </Pressable>
            )}
          </View>
          {photoMenu && !hasNativeMenu ? (
            <>
              <Pressable accessibilityLabel="Close menu" onPress={() => setPhotoMenu(false)} style={{ position: 'absolute', top: -3000, bottom: -3000, left: -3000, right: -3000, zIndex: 10 }} />
              <ContextMenu items={photoItems} width={220} style={{ left: -26, top: 108, zIndex: 20 }} onClose={() => setPhotoMenu(false)} />
            </>
          ) : null}
        </View>
      </View>

      <Sec title="Personal details">
      <View><Label>Name</Label><Field solid round value={name} onChangeText={setName} placeholder="Your name" accessibilityLabel="Name" /></View>
      <View>
        <Label>Phone</Label>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={'Country code, ' + country.name + ' ' + country.code} onPress={() => setPicker(true)}>
            <FieldBox solid>
              <Flag iso={country.iso} />
              <Text style={{ fontFamily: font.geist500, fontSize: 16, lineHeight: 22, color: c.ink }}>{country.code}</Text>
              <ChevronDown size={16} color={c.muted} />
            </FieldBox>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Field solid round value={phone} onChangeText={(t) => setPhone(t.replace(/\D/g, '').slice(0, country.max))} keyboardType="number-pad" placeholder="Phone number" accessibilityLabel="Phone number" />
          </View>
        </View>
      </View>
      <View><Label>Email</Label><Field solid round value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="Email" accessibilityLabel="Email" /></View>
      <View>
        <Label>Gender</Label>
        <Segmented items={['Male', 'Female', 'Other']} value={gender} onChange={setGender} />
      </View>
      <View>
        <Label>Date of birth</Label>
        <Field solid round value={dob} onChangeText={(t) => setDob(fmtDob(t))} keyboardType="number-pad" placeholder="DD/MM/YYYY" accessibilityLabel="Date of birth" error={dob.length === 10 && !dobOk} />
        {dob.length === 10 && !dobOk ? <Text style={{ marginTop: 8, marginLeft: 4, fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.amber }}>{age !== null && age < 18 ? 'You need to be 18 or older.' : 'Enter a real date, like 14/03/1992.'}</Text> : null}
      </View>

      </Sec>

      <Sec title="Professional details">
      <View><Label>Years of experience</Label><Field solid round value={years} onChangeText={(t) => setYears(t.replace(/\D/g, '').slice(0, 2))} keyboardType="number-pad" placeholder="Years" accessibilityLabel="Years of experience" /></View>
      <View>
        <Label>Languages you speak</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {LANGS.map((l) => {
            const on = langs.includes(l);
            return (
              <Pressable key={l} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={l} onPress={() => toggle(l)} hitSlop={4} style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: 22, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: on ? c.btn : c.surface, borderWidth: on ? 0 : 1, borderColor: c.line }}>
                {on ? <Check size={14} color={c.white} strokeWidth={3} /> : null}
                <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: on ? c.white : c.ink }}>{l}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View><Label>Qualifications</Label><NoteField value={qual} onChangeText={setQual} placeholder="Degrees and certificates" accessibilityLabel="Qualifications" maxLength={200} minHeight={90} /></View>
      <View><Label>Bio</Label><NoteField value={about} onChangeText={setAbout} placeholder="Tell members about yourself and how you coach" accessibilityLabel="Bio" maxLength={300} minHeight={120} /></View>
      </Sec>

      <Sheet visible={picker} onClose={() => setPicker(false)}>
        <SheetTitle title="Country code" onClose={() => setPicker(false)} />
        <SheetScroll>
          {COUNTRIES.map((k) => {
            const on = k.name === country.name;
            return (
              <Pressable key={k.name} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={k.name + ' ' + k.code} onPress={() => { setCountry(k); setPhone((p) => p.slice(0, k.max)); setPicker(false); }} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Flag iso={k.iso} size={32} />
                <Text style={{ flex: 1, fontFamily: font.geist500, fontSize: 16, lineHeight: 22, color: c.ink }}>{k.name}</Text>
                <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.muted }}>{k.code}</Text>
                {on ? <Check size={18} color={c.accent} /> : <View style={{ width: 18 }} />}
              </Pressable>
            );
          })}
        </SheetScroll>
      </Sheet>
    </View>
  );
}

// as in the member app: an amber warning, type DELETE to confirm, then the amber button. Amber, not red: it is a warning, not an alarm.
function DeleteAccount({ onDirty, onSave }: { onDirty: (d: boolean) => void; onSave: (fn: () => void) => void }) {
  const { showToast } = useStore();
  const [text, setText] = useState('');
  const ok = text.trim().toUpperCase() === 'DELETE';
  useEffect(() => { onDirty(ok); }, [ok, onDirty]);
  useEffect(() => { onSave(() => { haptic.warn(); showToast('Your gym admin will be asked to delete your account'); goBack('/profile'); }); }, [onSave, showToast]);
  return (
    <View style={{ gap: 20 }}>
      <View style={{ borderRadius: 24, backgroundColor: c.amberFill, padding: 18, gap: 6 }}>
        <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.amber }}>Delete your YourPal+ account</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 23, color: c.amber }}>Your gym admin removes it for you. Your members and plans stay with the gym and move to another trainer. You can cancel any time before it is done.</Text>
      </View>
      <View>
        <Label>Type DELETE to confirm</Label>
        <Field solid round value={text} onChangeText={setText} autoCapitalize="characters" autoCorrect={false} placeholder="DELETE" accessibilityLabel="Type DELETE to confirm" />
      </View>
      <Button label="Keep my account" kind="grey" height={52} onPress={() => goBack('/profile')} />
    </View>
  );
}

// read-only view of the profile; the Edit button opens the form
function DetailsPage() {
  const { programId } = useStore();
  const gymName = programs.find((p) => p.id === programId)?.gym ?? 'Antimatter';
  const k = COUNTRIES.find((x) => x.name === START.country) ?? INDIA;
  const age = ageOf(START.dob);
  const card = { borderRadius: 28, backgroundColor: c.card, paddingHorizontal: 18, paddingVertical: 4, overflow: 'hidden' } as const;
  return (
    <View>
      <View style={{ alignItems: 'center', paddingTop: 4 }}>
        <ProfileAvatar initials={TRAINER.initials} size={96} squircle />
        <Text accessibilityRole="header" style={{ marginTop: 14, fontFamily: font.geist400, fontSize: 28, lineHeight: 37, letterSpacing: -1.1, color: c.ink, textAlign: 'center' }}>{START.name}</Text>
        <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>{'Trainer at ' + gymName}</Text>
      </View>

      <H>Contact</H>
      <View style={card}>
        <InfoRow first label="Phone" value={k.code + ' ' + START.phone} />
        <InfoRow label="Email" value={START.email} />
        <CardEdge radius={28} />
      </View>

      <H>Personal</H>
      <View style={card}>
        <InfoRow first label="Gender" value={START.gender} />
        <InfoRow label="Date of birth" value={START.dob + (age !== null ? ', ' + age + ' years' : '')} />
        <CardEdge radius={28} />
      </View>

      <H>Professional</H>
      <View style={card}>
        <InfoRow first label="Experience" value={START.years + ' years'} />
        <View style={{ paddingVertical: 14, gap: 10, borderTopWidth: 1, borderTopColor: c.line }}>
          <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 22, color: c.muted }}>Languages</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {START.langs.split(',').map((l) => (
              <View key={l} style={{ height: 32, paddingHorizontal: 14, borderRadius: 16, backgroundColor: c.surface2, justifyContent: 'center' }}>
                <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.ink }}>{l}</Text>
              </View>
            ))}
          </View>
        </View>
        <View style={{ paddingVertical: 14, gap: 4, borderTopWidth: 1, borderTopColor: c.line }}>
          <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 22, color: c.muted }}>Qualifications</Text>
          <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 22, color: c.ink }}>{START.qual}</Text>
        </View>
        <CardEdge radius={28} />
      </View>

      <H>About you</H>
      <View style={{ borderRadius: 28, backgroundColor: c.card, padding: 18, overflow: 'hidden' }}>
        <Body>{START.about}</Body>
        <CardEdge radius={28} />
      </View>
    </View>
  );
}

function ChangePassword({ onDirty, onSave }: { onDirty: (d: boolean) => void; onSave: (fn: () => void) => void }) {
  const { showToast } = useStore();
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const longEnough = next.length >= 8;
  const matches = next.length > 0 && next === again;
  useEffect(() => { onDirty(cur.length > 0 && longEnough && matches); }, [cur, longEnough, matches, onDirty]);
  useEffect(() => { onSave(() => { showToast('Password changed'); goBack('/profile'); }); }, [onSave, showToast]);
  return (
    <View style={{ gap: 20 }}>
      <Body>Use at least 8 characters. You stay signed in on this phone.</Body>
      <View><Label>Current password</Label><Field solid round secureTextEntry value={cur} onChangeText={setCur} autoCapitalize="none" placeholder="Current password" accessibilityLabel="Current password" /></View>
      <View><Label>New password</Label><Field solid round secureTextEntry value={next} onChangeText={setNext} autoCapitalize="none" placeholder="New password" accessibilityLabel="New password" /></View>
      <View>
        <Label>Repeat new password</Label>
        <Field solid round secureTextEntry value={again} onChangeText={setAgain} autoCapitalize="none" placeholder="Repeat new password" accessibilityLabel="Repeat new password" error={again.length > 0 && !matches} />
        {again.length > 0 && !matches ? <Text style={{ marginTop: 8, marginLeft: 4, fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.amber }}>The two passwords are different.</Text> : null}
        {next.length > 0 && !longEnough ? <Text style={{ marginTop: 8, marginLeft: 4, fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.amber }}>{8 - next.length + ' more characters needed.'}</Text> : null}
      </View>
    </View>
  );
}

function ManageAccount() {
  const { showToast, programId } = useStore();
  const gym = programs.find((p) => p.id === programId) ?? programs[0];
  const [lang] = useState('English');
  return (
    <View>
      <H>Your account</H>
      <Group>
        <InfoRow first label="Role" value={TRAINER.role} />
        <InfoRow label="Gym" value={gym.gym} />
        <InfoRow label="Branch" value={gym.branch} />
        <InfoRow label="Language" value={lang} />
      </Group>
      <H>Your data</H>
      <Group>
        <ActionRow first Icon={Download} label="Download my data" sub="Members, plans and sessions as a file" onPress={() => { showToast('Preparing your file'); setTimeout(() => showToast('File saved to Downloads'), 1400); }} />
        <ActionRow Icon={Trash2} danger label="Delete my account" sub="Your gym admin removes it for you" onPress={() => showToast('Your gym admin will be asked to delete your account')} />
      </Group>
    </View>
  );
}

// a clock-style picker: hour, minute and am/pm wheels that scroll and snap
const ROW = 44;
const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1));
const MINS = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const AMPM = ['am', 'pm'];
function Wheel({ items, index, onChange, label, width }: { items: string[]; index: number; onChange: (i: number) => void; label: string; width: number }) {
  const ref = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { const t = setTimeout(() => ref.current?.scrollTo({ y: index * ROW, animated: false }), 30); return () => clearTimeout(t); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const settle = (y: number) => {
    const i = Math.max(0, Math.min(items.length - 1, Math.round(y / ROW)));
    ref.current?.scrollTo({ y: i * ROW, animated: true });
    if (i !== index) { haptic.pick(); onChange(i); }
  };
  return (
    <View accessibilityLabel={label} style={{ width, height: ROW * 5 }}>
      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToInterval={ROW}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onScroll={(e) => { const y = e.nativeEvent.contentOffset.y; if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => settle(y), 110); }}
        contentContainerStyle={{ paddingVertical: ROW * 2 }}
      >
        {items.map((t, i) => (
          <Pressable key={t} accessibilityRole="button" accessibilityState={{ selected: i === index }} accessibilityLabel={label + ' ' + t} onPress={() => { ref.current?.scrollTo({ y: i * ROW, animated: true }); haptic.pick(); onChange(i); }} style={{ height: ROW, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: i === index ? font.geist600 : font.geist500, fontSize: 22, lineHeight: 30, color: i === index ? c.ink : c.muted, opacity: i === index ? 1 : 0.55 }}>{t}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

function parseTime(t: string) { const m = /^(\d+):(\d+) (am|pm)$/.exec(t)!; return { h: +m[1] - 1, m: +m[2], p: m[3] === 'am' ? 0 : 1 }; }

function TimeWheelSheet({ title, value, onClose, onDone }: { title: string; value: string; onClose: () => void; onDone: (t: string) => void }) {
  const init = parseTime(value);
  const [h, setH] = useState(init.h);
  const [m, setM] = useState(init.m);
  const [p, setP] = useState(init.p);
  return (
    <View>
      <SheetTitle title={title} onClose={onClose} />
      <View style={{ alignItems: 'center', justifyContent: 'center', height: ROW * 5, marginBottom: 12 }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 24, right: 24, top: ROW * 2, height: ROW, borderRadius: 14, backgroundColor: c.surface2 }} />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Wheel label="Hour" items={HOURS} index={h} onChange={setH} width={80} />
          <Text style={{ fontFamily: font.geist600, fontSize: 22, lineHeight: 30, color: c.ink }}>:</Text>
          <Wheel label="Minute" items={MINS} index={m} onChange={setM} width={80} />
          <Wheel label="am or pm" items={AMPM} index={p} onChange={setP} width={80} />
        </View>
        <LinearGradient pointerEvents="none" colors={['#14161A', 'rgba(20,22,26,0.85)', 'rgba(20,22,26,0)']} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: ROW * 2 - 6 }} />
        <LinearGradient pointerEvents="none" colors={['rgba(20,22,26,0)', 'rgba(20,22,26,0.85)', '#14161A']} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: ROW * 2 - 6 }} />
      </View>
      <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
        <Button label="Done" kind="white" height={56} onPress={() => onDone((h + 1) + ':' + MINS[m] + ' ' + AMPM[p])} />
      </View>
    </View>
  );
}

function TimeRow({ label, value, first, onPress }: { label: string; value: string; first?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label + ', ' + value + ', change'} onPress={onPress} style={{ minHeight: 56, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderTopWidth: first ? 0 : 1, borderTopColor: c.line }}>
      <Text style={{ fontFamily: font.geist400, fontSize: 15, lineHeight: 22, color: c.muted }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 22, color: c.ink }}>{value}</Text>
        <ChevronRight size={16} color={c.muted} />
      </View>
    </Pressable>
  );
}

function NotificationSettings() {
  const [quiet, setQuiet] = useState({ from: '10:00 pm', until: '6:00 am' });
  const [pick, setPick] = useState<null | 'from' | 'until'>(null);
  const [s, setS] = useState({ messages: true, sessions: true, checkins: true, requests: true, assess: true, daily: false });
  const set = (k: keyof typeof s) => (v: boolean) => setS((o) => ({ ...o, [k]: v }));
  return (
    <View>
      <H>Members</H>
      <Group>
        <SwitchRow first label="New messages" sub="When a member writes to you" on={s.messages} onChange={set('messages')} />
        <SwitchRow label="Check-ins" sub="When a member arrives at the gym" on={s.checkins} onChange={set('checkins')} />
        <SwitchRow label="Plan change requests" sub="When a member asks for a change" on={s.requests} onChange={set('requests')} />
      </Group>
      <H>Your day</H>
      <Group>
        <SwitchRow first label="Session reminders" sub="30 minutes before a PT session" on={s.sessions} onChange={set('sessions')} />
        <SwitchRow label="Assessments due" sub="When a reassessment is coming up" on={s.assess} onChange={set('assess')} />
        <SwitchRow label="Daily summary" sub="One note at 8 pm with who needs you" on={s.daily} onChange={set('daily')} />
      </Group>
      <H>Quiet hours</H>
      <Group>
        <TimeRow first label="Quiet from" value={quiet.from} onPress={() => setPick('from')} />
        <TimeRow label="Quiet until" value={quiet.until} onPress={() => setPick('until')} />
      </Group>
      <Text style={{ marginTop: 10, paddingHorizontal: 4, fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>Messages from members you pinned still come through.</Text>
      <Sheet visible={!!pick} onClose={() => setPick(null)}>
        {pick ? <TimeWheelSheet key={pick} title={pick === 'from' ? 'Quiet from' : 'Quiet until'} value={quiet[pick]} onClose={() => setPick(null)} onDone={(t) => { setQuiet((o) => ({ ...o, [pick]: t })); setPick(null); }} /> : null}
      </Sheet>
    </View>
  );
}

// sample wording until the gym's legal team supplies the real policy
const PRIVACY: { h: string; t: string }[] = [
  { h: 'What we collect', t: 'Your name, phone number, email and photo, the members assigned to you, and the plans, sessions and assessments you record in the app.' },
  { h: 'How we use it', t: 'To run your account, show members their plans and progress, send the notifications you choose, and keep the app working. We do not sell your data.' },
  { h: 'What members see', t: 'Members see your name, photo, languages, experience and bio. Your phone number and email are not shown unless your gym turns that on.' },
  { h: 'Member health data', t: 'Health and body data belongs to the member. You can see it only for the members assigned to you, and only to coach them.' },
  { h: 'Who else can see it', t: 'Your gym admin can see your account and your members. Service providers that host the app process data for us under strict terms.' },
  { h: 'How long we keep it', t: 'We keep your data while your account is active. After you delete your account, your gym admin removes it within 30 days, except records the law requires us to keep.' },
  { h: 'Your choices', t: 'You can edit your details, change notifications, download your data and ask your gym to delete your account from Profile.' },
  { h: 'Contact', t: 'Questions about privacy go to Contact us in Profile. We reply within two working days.' },
];

function PrivacySettings() {
  return (
    <View style={{ gap: 22 }}>
      {PRIVACY.map((x, i) => (
        <View key={x.h} style={{ gap: 6 }}>
          <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 25, color: c.ink }}>{(i + 1) + '. ' + x.h}</Text>
          <Body>{x.t}</Body>
        </View>
      ))}
    </View>
  );
}

const FAQ: { q: string; a: string }[] = [
  { q: 'How do I give a member a plan?', a: 'Open Plans, pick or create a plan, then choose Attach to members. The member sees it right away and gets a notification.' },
  { q: 'How do I mark a PT session done?', a: 'Open the member and tap Mark done on the bar at the bottom. You can undo it for a few seconds afterwards.' },
  { q: 'Can I edit a plan a member already has?', a: 'Yes. Open the plan from the member page and tap the pencil. Changes reach the member as soon as you save.' },
  { q: 'Why can I not see a member?', a: 'Members appear once your gym assigns them to you. Ask your gym admin if someone is missing.' },
  { q: 'How do I switch gyms?', a: 'On your profile, under Your gyms, tap the gym you want to look at.' },
];

function HelpPage() {
  const { showToast } = useStore();
  const [open, setOpen] = useState<number | null>(0);
  return (
    <View>
      <H>Common questions</H>
      <Group>
        {FAQ.map((f, i) => {
          const on = open === i;
          return (
            <View key={f.q} style={{ borderTopWidth: i === 0 ? 0 : 1, borderTopColor: c.line }}>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: on }} accessibilityLabel={f.q} onPress={() => { haptic.pick(); setOpen(on ? null : i); }} style={{ minHeight: 60, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Text style={{ flex: 1, fontFamily: font.geist500, fontSize: 15, lineHeight: 22, color: c.ink }}>{f.q}</Text>
                <View style={{ transform: [{ rotate: on ? '180deg' : '0deg' }] }}><ChevronDown size={18} color={c.muted} /></View>
              </Pressable>
              {on ? <Animated.View entering={FadeIn.duration(160)} style={{ paddingBottom: 14 }}><Body>{f.a}</Body></Animated.View> : null}
            </View>
          );
        })}
      </Group>
      <H>Still stuck</H>
      <Group>
        <ActionRow first Icon={MessageCircle} label="Contact us" sub="We reply within a working day" onPress={() => { haptic.open(); router.push('/profile/contact' as never); }} />
        <ActionRow Icon={CalendarClock} label="Request a walkthrough" sub="A 20 minute call with our team" onPress={() => showToast('We will call you to fix a time')} />
      </Group>
    </View>
  );
}

function ContactPage() {
  const { showToast } = useStore();
  return (
    <View>
      <H>Reach us</H>
      <Group>
        <ActionRow first Icon={MessageCircle} label="Chat with support" sub="Usually answered in under an hour" onPress={() => showToast('Support chat opens here')} />
        <ActionRow Icon={Phone} label="Call us" sub="+91 80 4000 1234" onPress={() => showToast('Calling support')} />
        <ActionRow Icon={Mail} label="Email us" sub="support@sarvika.fit" onPress={() => showToast('Opening your mail')} />
      </Group>
      <H>Support hours</H>
      <Group>
        <InfoRow first label="Monday to Saturday" value="9 am to 7 pm" />
        <InfoRow label="Sunday" value="Closed" />
      </Group>
      <Text style={{ marginTop: 10, paddingHorizontal: 4, fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>Add your gym name and the member's name when you write, so we can find it fast.</Text>
    </View>
  );
}

const TERMS: { h: string; t: string }[] = [
  { h: 'Using the app', t: 'The trainer app is for trainers who work at a gym on YourPal. Your gym gives you access and can remove it at any time.' },
  { h: 'Member information', t: 'You can see a member only while they are assigned to you. Use their details only to coach them, and never share them outside the gym.' },
  { h: 'Plans and advice', t: 'Workout and diet plans you write are your professional advice. Check a member\'s health notes before you give them a plan.' },
  { h: 'Your account', t: 'Keep your password to yourself. You are responsible for what is done with your account until you tell us it was lost.' },
  { h: 'Changes', t: 'We may update these terms. When we do, we tell you in the app before the change starts.' },
];

function TermsPage() {
  return (
    <View style={{ gap: 22 }}>
      {TERMS.map((x, i) => (
        <View key={x.h} style={{ gap: 6 }}>
          <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 25, color: c.ink }}>{(i + 1) + '. ' + x.h}</Text>
          <Body>{x.t}</Body>
        </View>
      ))}
    </View>
  );
}

export default function ProfilePage() {
  const { page } = useLocalSearchParams<{ page: string }>();
  const ins = useSafeAreaInsets();
  const key = TITLES[page as string] ? (page as string) : 'edit';
  const meta = TITLES[key];
  const [canSave, setCanSave] = useState(false);
  const saveRef = React.useRef<() => void>(() => {});
  const registerSave = React.useCallback((fn: () => void) => { saveRef.current = fn; }, []);
  const form = key === 'edit' || key === 'password' || key === 'delete';
  const hasEdit = key === 'details';
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <View pointerEvents="none" style={{ position: 'absolute', left: -140, top: -150 }}>
        <SoftGlow color="#7FA6FF" size={460} opacity={0.22} />
      </View>
      <PageHeader title={meta.title} sub={meta.sub} onBack={() => goBack('/profile')} />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(ins.top, 0) + 8 + 56 + 16, paddingHorizontal: 16, paddingBottom: form || hasEdit ? 170 : 60 }}>
        <Animated.View entering={FadeIn.duration(180)}>
          {key === 'edit' ? <EditProfile onDirty={setCanSave} onSave={registerSave} /> : null}
          {key === 'password' ? <ChangePassword onDirty={setCanSave} onSave={registerSave} /> : null}
          {key === 'account' ? <ManageAccount /> : null}
          {key === 'details' ? <DetailsPage /> : null}
          {key === 'delete' ? <DeleteAccount onDirty={setCanSave} onSave={registerSave} /> : null}
          {key === 'notifications' ? <NotificationSettings /> : null}
          {key === 'privacy' ? <PrivacySettings /> : null}
          {key === 'help' ? <HelpPage /> : null}
          {key === 'contact' ? <ContactPage /> : null}
          {key === 'terms' ? <TermsPage /> : null}
        </Animated.View>
      </ScrollView>
      {hasEdit ? (
        <BottomAction>
          <Button label="Edit profile" kind="white" height={56} onPress={() => router.push('/profile/edit' as never)} />
        </BottomAction>
      ) : null}
      {form ? (
        <BottomAction>
          {key === 'delete' ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Delete account" accessibilityState={{ disabled: !canSave }} disabled={!canSave} onPress={() => saveRef.current()} style={{ height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: c.amber, opacity: canSave ? 1 : 0.35 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.dark }}>Delete account</Text>
            </Pressable>
          ) : <Button label={key === 'password' ? 'Change password' : 'Save changes'} kind="white" height={56} disabled={!canSave} onPress={() => saveRef.current()} />}
        </BottomAction>
      ) : null}
    </View>
  );
}
