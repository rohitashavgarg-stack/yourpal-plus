import React, { useEffect, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import { ArrowLeft, Check, ChevronDown, Eye, EyeOff, Pencil, Smartphone, User } from 'lucide-react-native';
import { c, font, fontSizes } from '@/theme/tokens';
import { COUNTRIES, Country, INDIA, flagUri, isValidNumber } from '@/mock/countries';
import { useStore } from '@/state/store';
import { Txt } from '@/ui/primitives';
import { GlassBackdrop, ProgressiveBlur, hasLiquidGlass } from '@/ui/Glass';
import { Logo } from '@/ui/Logo';
import { Field, FieldBox } from '@/ui/Field';
import { OtpInput } from '@/ui/OtpInput';
import { Sheet, SheetScroll, SheetTitle } from '@/ui/Overlays';

function Flag({ iso, size = 24 }: { iso: string; size?: number }) {
  return <Image accessibilityIgnoresInvertColors source={{ uri: flagUri(iso) }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.surface2 }} />;
}

const mmss = (s: number) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

// The buttons of this page, made for the picture behind them. The main one is solid white; while it cannot be pressed yet it is a soft see-through white with a
// light edge (not grey), so it still belongs to the picture. The other one is an outline.
function LoginButton({ label, onPress, disabled, ghost, icon }: { label: string; onPress: () => void; disabled?: boolean; ghost?: boolean; icon?: React.ReactNode }) {
  const solid = !ghost && !disabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        height: 56,
        borderRadius: 28,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        backgroundColor: solid ? c.white : disabled && !ghost ? c.muted : 'transparent', // disabled: a plain solid fill, no glass and not see-through
        overflow: !solid && !disabled && hasLiquidGlass ? 'visible' : 'hidden',
        borderWidth: 1,
        borderColor: solid ? c.white : disabled && !ghost ? c.muted : ghost && !hasLiquidGlass ? 'rgba(255,255,255,0.34)' : 'transparent',
        opacity: pressed ? 0.85 : 1,
      })}
    >
      {solid || (disabled && !ghost) ? null : <GlassBackdrop radius={28} frost={90} tint={ghost ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.3)'} />}
      {icon}
      <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: solid ? '#0B0B4A' : disabled && !ghost ? c.bg : c.white }}>{label}</Text>
    </Pressable>
  );
}

// ------ or ------
function Or() {
  return (
    <View accessibilityElementsHidden style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 4 }}>
      <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.28)' }} />
      <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 18, color: 'rgba(255,255,255,0.7)' }}>or</Text>
      <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.28)' }} />
    </View>
  );
}

// The sign-in picture: a runner, a doctor and a woman with an apple walking toward the city at dusk. It is the background of the whole page, sharp and
// covering the full height and width, until just above the sign-in text. From there down it is frosted: blurred more and more, and turning deep blue, so
// the text and the fields read clearly with no card behind them.
function LoginArt({ w, h, from }: { w: number; h: number; from: number }) {
  if (!w || !h) return null;
  const k = Math.max(w / 912, h / 1725);
  const iw = 912 * k;
  const ih = 1725 * k;
  const start = Math.max(0, Math.min(h - 120, from - 80)); // a little above the heading, so the heading is already on the frosted part
  const bh = h - start;
  const mask = 'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.8) 16%, #000 34%)';
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' }}>
      <Image accessibilityIgnoresInvertColors accessibilityLabel="A runner, a doctor and a woman with an apple walking toward the city at dusk" source={require('../../assets/login-illustration.jpg')} resizeMode="cover" style={{ position: 'absolute', left: (w - iw) / 2, top: 0, width: iw, height: ih }} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: bh }}>
        {Platform.OS === 'web' ? (
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backdropFilter: 'blur(30px)', WebkitBackdropFilter: 'blur(30px)', maskImage: mask, WebkitMaskImage: mask } as never} />
        ) : (
          <>
            <ProgressiveBlur edge="bottom" height={bh} />
            <ProgressiveBlur edge="bottom" height={bh * 0.8} />
            <ProgressiveBlur edge="bottom" height={bh * 0.6} />
          </>
        )}
        <LinearGradient colors={['rgba(36,28,150,0)', 'rgba(30,24,128,0.5)', 'rgba(14,12,86,0.85)']} locations={[0, 0.3, 1]} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
      </View>
    </View>
  );
}

type Step = 'phone' | 'code' | 'username' | 'forgot' | 'sent';

// Two ways in. By mobile number: the number, then a 6 digit code. By username: the username and a password. A forgotten password goes to its own page
// (the username), and then to a page that says the reset link is on its way to the email of that account.
export default function SignIn() {
  const ins = useSafeAreaInsets();
  const { signIn, showToast } = useStore();
  const [country, setCountry] = useState<Country>(INDIA);
  const [picker, setPicker] = useState(false);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [formTop, setFormTop] = useState(0); // where the sign-in text starts, so the picture can be frosted from just above it
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<Step>('phone');
  const [secs, setSecs] = useState(30);
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const valid = isValidNumber(country, phone);
  const userOk = user.trim().length >= 3;

  // the resend countdown runs while the code page or the reset link page is open
  useEffect(() => {
    if ((step !== 'code' && step !== 'sent') || secs <= 0) return;
    const t = setTimeout(() => setSecs((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [step, secs]);

  const send = () => {
    setSecs(30);
    setCode('');
    setStep('code');
  };
  const go = (s: Step) => {
    setStep(s);
    setCode('');
  };
  const enter = () => {
    signIn();
    router.replace('/dashboard');
  };
  const spaced = phone.length > 5 ? phone.slice(0, 5) + ' ' + phone.slice(5) : phone;
  // the email the reset link goes to, hidden but for its first letter (the real one comes from the account)
  const mail = (user.trim().charAt(0) || 'u').toLowerCase() + '•••••@sarvika.fit';

  const heading =
    step === 'phone' ? 'Your members, plans and sessions in one place' : step === 'code' ? 'Enter the code' : step === 'username' ? 'Sign in with your username' : step === 'forgot' ? 'Forgot your password?' : 'Check your email';
  const sub =
    step === 'phone' ? 'Sign in with the number your gym has on file.' : step === 'code' ? 'We sent a 6 digit code to' : step === 'username' ? 'Use the username and password your gym gave you.' : step === 'forgot' ? 'Enter your username. We will send a link to reset your password to the email on that account.' : null;

  return (
    <KeyboardAvoidingView behavior="padding" onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })} style={{ flex: 1, backgroundColor: c.bg, overflow: 'hidden' }}>
      <LoginArt w={box.w} h={box.h} from={formTop || box.h * 0.55} />
      {/* a soft dark fade at the top of the picture, so the white logo stands out from the clouds */}
      <LinearGradient pointerEvents="none" colors={['rgba(6,8,22,0.62)', 'rgba(6,8,22,0.28)', 'rgba(6,8,22,0)']} locations={[0, 0.55, 1]} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: Math.max(ins.top, 0) + 190 }} />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingTop: Math.max(ins.top, 0) + 40, paddingHorizontal: 16, paddingBottom: Math.max(ins.bottom, 16) + 8, justifyContent: 'space-between' }}>
        <Animated.View entering={FadeInDown.duration(450)} style={{ paddingHorizontal: 4, alignItems: 'flex-start' }}>
          <Logo size={84} />
        </Animated.View>

        <View style={{ flex: 1, minHeight: 8 }} />

        <Animated.View key={step} entering={FadeInDown.duration(380).delay(step === 'phone' ? 300 : 0)} exiting={FadeOut.duration(120)} onLayout={(e) => setFormTop(e.nativeEvent.layout.y)} style={{ gap: 16 }}>
          {step === 'forgot' || step === 'sent' ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Back to sign in" onPress={() => go('username')} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4, alignSelf: 'flex-start' }}>
              <ArrowLeft size={18} color={c.ink} />
              <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.ink }}>Back to sign in</Text>
            </Pressable>
          ) : null}
          <View style={{ gap: 8, paddingHorizontal: 4 }}>
            <Text accessibilityRole="header" style={{ fontFamily: font.geist400, fontSize: fontSizes.xl3Plus, lineHeight: 37, letterSpacing: -1.1, color: c.ink }}>
              {heading}
            </Text>
            {sub ? <Txt variant="sub">{sub}</Txt> : null}
            {step === 'sent' ? (
              <Txt variant="sub">
                We sent a link to <Text style={{ fontFamily: font.geist600, color: c.ink }}>{mail}</Text>. Open it to choose a new password. It works for 30 minutes.
              </Txt>
            ) : null}
          </View>

          {step === 'phone' ? (
            <>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable accessibilityRole="button" accessibilityLabel={'Country code, ' + country.name + ' ' + country.code} onPress={() => setPicker(true)}>
                  <FieldBox solid glass>
                    <Flag iso={country.iso} />
                    <Text style={{ fontFamily: font.geist500, fontSize: 16, lineHeight: 22, color: c.ink }}>{country.code}</Text>
                    <ChevronDown size={16} color="rgba(255,255,255,0.7)" />
                  </FieldBox>
                </Pressable>
                <View style={{ flex: 1 }}>
                  <Field
                    value={phone}
                    onChangeText={(t) => setPhone(t.replace(/\D/g, '').slice(0, country.max))}
                    keyboardType="number-pad"
                    solid
                    glass
                    placeholder="Phone number"
                    accessibilityLabel="Phone number"
                  />
                </View>
              </View>
              <LoginButton label="Send code" disabled={!valid} onPress={send} />
              <Or />
              <LoginButton label="Continue with username" ghost icon={<User size={18} color={c.white} />} onPress={() => go('username')} />
            </>
          ) : null}

          {step === 'code' ? (
            <>
              {/* the number sits right under the line, with a way to change it */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4, marginTop: -8 }}>
                <Flag iso={country.iso} size={22} />
                <Text style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 24, color: c.ink }}>{country.code} {spaced}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Change phone number"
                  onPress={() => go('phone')}
                  hitSlop={8}
                  style={{ height: 32, borderRadius: 16, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6, overflow: 'hidden', backgroundColor: hasLiquidGlass ? 'transparent' : 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: hasLiquidGlass ? 'transparent' : 'rgba(255,255,255,0.3)' }}
                >
                  {hasLiquidGlass ? <GlassBackdrop radius={16} /> : null}
                  <Pencil size={13} color={c.white} />
                  <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.white }}>Change</Text>
                </Pressable>
              </View>
              <OtpInput value={code} onChange={setCode} autoFocus glass />
              <View style={{ alignItems: 'center', minHeight: 24, justifyContent: 'center' }}>
                {secs > 0 ? (
                  <Txt variant="sub" style={{ fontSize: 13 }}>Resend code in {mmss(secs)}</Txt>
                ) : (
                  <Pressable accessibilityRole="button" accessibilityLabel="Resend code" hitSlop={10} onPress={() => { setSecs(30); showToast('Code sent again'); }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.white }}>Resend code</Text>
                  </Pressable>
                )}
              </View>
              <LoginButton label="Sign in" disabled={code.length !== 6} onPress={enter} />
            </>
          ) : null}

          {step === 'username' ? (
            <>
              <Field value={user} onChangeText={setUser} autoCapitalize="none" autoCorrect={false} solid glass placeholder="Username" accessibilityLabel="Username" leading={<User size={18} color="rgba(255,255,255,0.7)" />} />
              <Field
                value={pass}
                onChangeText={setPass}
                secureTextEntry={!showPass}
                autoCapitalize="none"
                solid
                glass
                placeholder="Password"
                accessibilityLabel="Password"
                trailing={
                  <Pressable accessibilityRole="button" accessibilityLabel={showPass ? 'Hide password' : 'Show password'} onPress={() => setShowPass((v) => !v)} hitSlop={10}>
                    {showPass ? <EyeOff size={20} color="rgba(255,255,255,0.75)" /> : <Eye size={20} color="rgba(255,255,255,0.75)" />}
                  </Pressable>
                }
              />
              <Pressable accessibilityRole="button" accessibilityLabel="Forgot password" onPress={() => go('forgot')} hitSlop={8} style={{ alignSelf: 'flex-end', paddingHorizontal: 4, marginTop: -6 }}>
                <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.white }}>Forgot password?</Text>
              </Pressable>
              <LoginButton label="Sign in" disabled={!userOk || pass.length < 6} onPress={enter} />
              <Or />
              <LoginButton label="Continue with mobile number" ghost icon={<Smartphone size={18} color={c.white} />} onPress={() => go('phone')} />
            </>
          ) : null}

          {step === 'forgot' ? (
            <>
              <Field value={user} onChangeText={setUser} autoCapitalize="none" autoCorrect={false} solid glass placeholder="Username" accessibilityLabel="Username" leading={<User size={18} color="rgba(255,255,255,0.7)" />} />
              <LoginButton label="Send reset link" disabled={!userOk} onPress={() => { setSecs(30); setStep('sent'); }} />
            </>
          ) : null}

          {step === 'sent' ? (
            <>
              <LoginButton label="Back to sign in" onPress={() => go('username')} />
              <View style={{ alignItems: 'center', minHeight: 24, justifyContent: 'center' }}>
                {secs > 0 ? (
                  <Txt variant="sub" style={{ fontSize: 13 }}>Did not get it? Send again in {mmss(secs)}</Txt>
                ) : (
                  <Pressable accessibilityRole="button" accessibilityLabel="Send the link again" hitSlop={10} onPress={() => { setSecs(30); showToast('Link sent again'); }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.white }}>Send the link again</Text>
                  </Pressable>
                )}
              </View>
            </>
          ) : null}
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
