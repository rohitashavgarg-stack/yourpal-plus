import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Eye, EyeOff, Lock } from 'lucide-react-native';
import { c, font, fontSizes, radii } from '@/theme/tokens';
import { useStore } from '@/state/store';
import { Button } from '@/ui/primitives';
import { Field } from '@/ui/Field';
import { BottomAction, Glow, PageHeader } from '@/ui/Shell';
import { goBack } from '@/ui/nav';
import { FieldLabel } from '@/components/SelectField';

// Change password: the current one, a new one that meets four rules (each ticks off as it is met), and the new one again.
// Update password is on only when every rule is met, the two new passwords match, and the new one is not the one in use.
// The password is not checked against a server here: this is the page, the sample app has no accounts behind it.

const RULES: { label: string; ok: (p: string) => boolean }[] = [
  { label: '8–20 characters', ok: (p) => p.length >= 8 && p.length <= 20 },
  { label: 'One uppercase letter (A–Z)', ok: (p) => /[A-Z]/.test(p) },
  { label: 'One lowercase letter (a–z)', ok: (p) => /[a-z]/.test(p) },
  { label: 'One number (0–9)', ok: (p) => /\d/.test(p) },
];

// a password box with an eye to show or hide what was typed
function PasswordField({ label, value, onChange, placeholder, error, autoFocus }: { label: string; value: string; onChange: (v: string) => void; placeholder: string; error?: boolean; autoFocus?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <View>
      <FieldLabel>{label}</FieldLabel>
      <Field
        solid
        round
        error={error}
        value={value}
        onChangeText={(v) => onChange(v.replace(/\s/g, '').slice(0, 64))}
        placeholder={placeholder}
        secureTextEntry={!show}
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus={autoFocus}
        textContentType="password"
        accessibilityLabel={label}
        trailing={
          <Pressable accessibilityRole="button" accessibilityLabel={(show ? 'Hide ' : 'Show ') + label.toLowerCase()} onPress={() => setShow((s) => !s)} hitSlop={10}>
            {show ? <EyeOff size={20} color={c.muted} /> : <Eye size={20} color={c.muted} />}
          </Pressable>
        }
      />
    </View>
  );
}

export default function ChangePassword() {
  const ins = useSafeAreaInsets();
  const { showToast } = useStore();
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const top = Math.max(ins.top, 0) + 8 + 56 + 12;
  const met = RULES.map((r) => r.ok(next));
  const strong = met.every(Boolean);
  const mismatch = !!again && again !== next;
  const same = !!next && next === cur;
  const ready = cur.length > 0 && strong && again === next && !same;
  const update = () => {
    showToast('Password updated');
    goBack('/profile');
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Glow k="members" />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 16, paddingBottom: 140, gap: 20 }}>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: c.accentFill, alignItems: 'center', justifyContent: 'center' }}>
            <Lock size={30} color={c.accent} />
          </View>
          <Text accessibilityRole="header" style={{ marginTop: 10, fontFamily: font.geist600, fontSize: 22, lineHeight: 29, color: c.ink }}>Choose a strong password</Text>
          <Text style={{ textAlign: 'center', fontFamily: font.geist400, fontSize: fontSizes.md, lineHeight: 20, color: c.muted }}>Your new password should be different from previous passwords</Text>
        </View>

        <PasswordField label="Current password" value={cur} onChange={setCur} placeholder="Enter your current password" autoFocus />
        <PasswordField label="New password" value={next} onChange={setNext} placeholder="Enter new password" error={same} />
        {same ? <Text style={{ marginTop: -12, marginLeft: 6, fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.amber }}>The new password must be different from the current one</Text> : null}

        <View accessible accessibilityLabel={'Your new password needs: ' + RULES.map((r, i) => r.label + (met[i] ? ', done' : ', not yet')).join('; ')} style={{ borderRadius: radii.lg, backgroundColor: c.card, padding: 16, gap: 12 }}>
          <Text style={{ fontFamily: font.geist500, fontSize: fontSizes.md, lineHeight: 20, color: c.muted }}>Your new password needs:</Text>
          {RULES.map((r, i) => (
            <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: met[i] ? 0 : 1.5, borderColor: c.greyFill, backgroundColor: met[i] ? c.good : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {met[i] ? <Check size={14} color={c.dark} strokeWidth={3} /> : null}
              </View>
              <Text style={{ fontFamily: font.geist500, fontSize: fontSizes.base, lineHeight: 21, color: met[i] ? c.ink : c.muted }}>{r.label}</Text>
            </View>
          ))}
        </View>

        <View>
          <PasswordField label="Re-enter new password" value={again} onChange={setAgain} placeholder="Confirm password" error={mismatch} />
          {mismatch ? <Text style={{ marginTop: 6, marginLeft: 6, fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.amber }}>The passwords do not match</Text> : null}
        </View>
      </ScrollView>

      <PageHeader title="Change password" />
      <BottomAction>
        <Button label="Update password" onPress={update} disabled={!ready} />
      </BottomAction>
    </View>
  );
}
