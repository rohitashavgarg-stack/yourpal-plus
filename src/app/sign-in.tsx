import React, { useEffect, useState } from 'react';
import { Image, KeyboardAvoidingView, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient as SvgGrad, Path, Rect, Stop } from 'react-native-svg';
import { Check, ChevronDown, Pencil } from 'lucide-react-native';
import { c, font, fontSizes } from '@/theme/tokens';
import { COUNTRIES, Country, INDIA, flagUri, isValidNumber } from '@/mock/countries';
import { useStore } from '@/state/store';
import { Button, Txt } from '@/ui/primitives';
import { SoftGlow } from '@/ui/Glass';
import { Field, FieldBox } from '@/ui/Field';
import { OtpInput } from '@/ui/OtpInput';
import { Sheet, SheetScroll, SheetTitle } from '@/ui/Overlays';

function Flag({ iso, size = 24 }: { iso: string; size?: number }) {
  return <Image accessibilityIgnoresInvertColors source={{ uri: flagUri(iso) }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.surface2 }} />;
}

// The YourPal+ mark: a blue rounded square with a dumbbell, the same object the member app uses for training.
function Mark({ size = 44 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <SvgGrad id="lm" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#7FA6FF" />
          <Stop offset="1" stopColor="#3A6FEA" />
        </SvgGrad>
      </Defs>
      <Rect x="0" y="0" width="48" height="48" rx="14" fill="url(#lm)" />
      <Rect x="0.5" y="0.5" width="47" height="47" rx="13.5" fill="none" stroke="#FFFFFF" strokeOpacity={0.35} />
      <Path d="M10 20 H13 V28 H10 Z M13 16 H17 V32 H13 Z M31 16 H35 V32 H31 Z M35 20 H38 V28 H35 Z M17 22.5 H31 V25.5 H17 Z" fill="#FFFFFF" />
    </Svg>
  );
}

const mmss = (s: number) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

function Breathe({ children }: { children: React.ReactNode }) {
  const o = useSharedValue(0.75);
  useEffect(() => {
    o.value = withRepeat(withSequence(withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }), withTiming(0.75, { duration: 3200, easing: Easing.inOut(Easing.sin) })), -1);
  }, [o]);
  const st = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={st}>{children}</Animated.View>;
}

export default function SignIn() {
  const ins = useSafeAreaInsets();
  const { signIn, showToast } = useStore();
  const [country, setCountry] = useState<Country>(INDIA);
  const [picker, setPicker] = useState(false);
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [secs, setSecs] = useState(30);
  const valid = isValidNumber(country, phone);

  // the resend countdown runs while the code screen is open
  useEffect(() => {
    if (step !== 'code' || secs <= 0) return;
    const t = setTimeout(() => setSecs((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [step, secs]);

  const send = () => {
    setSecs(30);
    setCode('');
    setStep('code');
  };
  const spaced = phone.length > 5 ? phone.slice(0, 5) + ' ' + phone.slice(5) : phone;

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      {/* one soft blue light in the top left corner that slowly breathes */}
      <Animated.View pointerEvents="none" entering={FadeIn.duration(900)} style={{ position: 'absolute', left: -160, top: -170 }}>
        <Breathe><SoftGlow color={c.btn} size={560} opacity={0.34} /></Breathe>
      </Animated.View>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingTop: Math.max(ins.top, 0) + 56, paddingHorizontal: 16, paddingBottom: Math.max(ins.bottom, 16) + 16, justifyContent: 'space-between' }}>
        <Animated.View entering={FadeInDown.duration(450)} style={{ paddingHorizontal: 4, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Mark />
          <Text style={{ fontFamily: font.geist600, fontSize: 30, lineHeight: 38, letterSpacing: -1, color: c.ink }}>
            YourPal<Text style={{ color: c.accent }}>+</Text>
          </Text>
        </Animated.View>

        <Animated.View entering={FadeIn.duration(800).delay(200)} style={{ flex: 1, minHeight: 280, paddingVertical: 8, alignItems: 'center', justifyContent: 'center' }}>
          <Image accessibilityIgnoresInvertColors accessibilityLabel="A trainer getting ready for a session" source={require('../../assets/login-fitness.webp')} resizeMode="contain" style={{ width: '100%', height: 264 }} />
        </Animated.View>

        <Animated.View key={step} entering={FadeInDown.duration(380).delay(step === 'phone' ? 300 : 0)} exiting={FadeOut.duration(120)} style={{ gap: 16 }}>
          <View style={{ gap: 8, paddingHorizontal: 4 }}>
            <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: fontSizes.xl3Plus, lineHeight: 37, letterSpacing: -1.1, color: c.ink }}>
              {step === 'phone' ? 'Your members, plans and sessions in one place' : 'Enter the code'}
            </Text>
            {step === 'phone' ? (
              <Txt variant="sub">Sign in with the number your gym has on file.</Txt>
            ) : (
              <Txt variant="sub">We sent a 6 digit code to</Txt>
            )}
          </View>

          {step === 'phone' ? (
            <>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable accessibilityRole="button" accessibilityLabel={'Country code, ' + country.name + ' ' + country.code} onPress={() => setPicker(true)}>
                  <FieldBox solid>
                    <Flag iso={country.iso} />
                    <Text style={{ fontFamily: font.geist500, fontSize: 16, lineHeight: 22, color: c.ink }}>{country.code}</Text>
                    <ChevronDown size={16} color={c.muted} />
                  </FieldBox>
                </Pressable>
                <View style={{ flex: 1 }}>
                  <Field
                    value={phone}
                    onChangeText={(t) => setPhone(t.replace(/\D/g, '').slice(0, country.max))}
                    keyboardType="number-pad"
                    solid
                    placeholder="Phone number"
                    accessibilityLabel="Phone number"
                  />
                </View>
              </View>
              <Button label="Send code" kind="white" height={56} disabled={!valid} onPress={send} />
            </>
          ) : (
            <>
              {/* the number sits right under the line, with a way to change it */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4, marginTop: -8 }}>
                <Flag iso={country.iso} size={22} />
                <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{country.code} {spaced}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Change phone number"
                  onPress={() => { setStep('phone'); setCode(''); }}
                  hitSlop={8}
                  style={{ height: 32, borderRadius: 16, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.surface2, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' }}
                >
                  <Pencil size={13} color={c.accent} />
                  <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.accent }}>Change</Text>
                </Pressable>
              </View>
              <OtpInput value={code} onChange={setCode} autoFocus />
              <View style={{ alignItems: 'center', minHeight: 24, justifyContent: 'center' }}>
                {secs > 0 ? (
                  <Txt variant="sub" style={{ fontSize: 13 }}>Resend code in {mmss(secs)}</Txt>
                ) : (
                  <Pressable accessibilityRole="button" accessibilityLabel="Resend code" hitSlop={10} onPress={() => { setSecs(30); showToast('Code sent again'); }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.accent }}>Resend code</Text>
                  </Pressable>
                )}
              </View>
              <Button label="Sign in" kind="white" height={56} disabled={code.length !== 6} onPress={() => { signIn(); router.replace('/dashboard'); }} />
            </>
          )}
          <Txt variant="sub" style={{ fontSize: 12, lineHeight: 17, textAlign: 'center' }}>By continuing you agree to the terms and privacy policy.</Txt>
        </Animated.View>
      </ScrollView>

      <Sheet visible={picker} onClose={() => setPicker(false)}>
        <SheetTitle title="Country code" onClose={() => setPicker(false)} />
        <SheetScroll>
          {COUNTRIES.map((k) => {
            const on = k.name === country.name;
            return (
              <Pressable
                key={k.name}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                accessibilityLabel={k.name + ' ' + k.code}
                onPress={() => { setCountry(k); setPhone((p) => p.slice(0, k.max)); setPicker(false); }}
                style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 }}
              >
                <Flag iso={k.iso} size={32} />
                <Text style={{ flex: 1, fontFamily: font.geist500, fontSize: 16, lineHeight: 22, color: c.ink }}>{k.name}</Text>
                <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.muted }}>{k.code}</Text>
                {on ? <Check size={18} color={c.accent} /> : <View style={{ width: 18 }} />}
              </Pressable>
            );
          })}
        </SheetScroll>
      </Sheet>
    </KeyboardAvoidingView>
  );
}
