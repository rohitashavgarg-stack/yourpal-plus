import React, { useEffect, useMemo, useRef, useState } from 'react';
import Svg, { Circle, Defs, Line, RadialGradient, Rect, Stop } from 'react-native-svg';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { Keyboard, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ClipboardList, Dumbbell, MessageSquare, Mic, Search, Users, Utensils, X } from 'lucide-react-native';
import { c, font, fontSizes } from '@/theme/tokens';
import { members, plans } from '@/mock/data';
import { useNotifs } from '@/mock/notifications';
import { Avatar } from '@/ui/primitives';
import { GlassBtn } from '@/ui/Shell';
import { haptic } from '@/ui/haptic';

// One search for the whole app: members, plans, chat and requests. A big bare field with a changing hint. At first: suggested members as avatars, then a few plans. Typing: results in groups, narrowed by tabs.
type Kind = 'member' | 'plan' | 'chat' | 'request';
type Hit = { key: string; kind: Kind; route: string; title: string; sub: string; tone?: 'good' | 'warn' | 'mute'; text: string; diet?: boolean; avatar?: string };
const SCOPES: { key: 'all' | Kind; label: string; head: string; Icon: typeof Users }[] = [
  { key: 'all', label: 'All', head: '', Icon: Search },
  { key: 'member', label: 'Members', head: 'Members', Icon: Users },
  { key: 'plan', label: 'Plans', head: 'Plans', Icon: Dumbbell },
  { key: 'chat', label: 'Chat', head: 'Chat', Icon: MessageSquare },
  { key: 'request', label: 'Requests', head: 'Requests', Icon: ClipboardList },
];
const STATIC: Hit[] = [
  ...members.map((x) => ({ key: 'm' + x.id, kind: 'member' as const, avatar: x.name, route: '/member/' + x.id, title: x.name, sub: x.goal + (x.status.label ? ', ' + x.status.label : ''), tone: x.status.tone, text: x.name + ' ' + x.goal })),
  ...plans.map((x) => ({ key: 'p' + x.id, kind: 'plan' as const, route: '/plan/' + x.id, title: x.name, sub: x.meta + ', ' + x.status.toLowerCase(), text: x.name + ' ' + (x.goal ?? '') + ' ' + x.kind, diet: x.kind === 'diet' })),
];

// Voice search. The speech package has native code: it works on the web and in a development build, not in Expo Go (there it is missing, so the mic only puts the cursor in the field and the keyboard's own microphone does the dictation).
type SpeechModule = typeof import('expo-speech-recognition').ExpoSpeechRecognitionModule;
let Speech: SpeechModule | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Speech = require('expo-speech-recognition').ExpoSpeechRecognitionModule as SpeechModule;
} catch {
  Speech = null;
}

// Sound bars that move while the phone is listening.
function Bar({ i, color, max }: { i: number; color: string; max: number }) {
  const h = useSharedValue(0.3);
  useEffect(() => {
    h.value = withDelay(i * 110, withRepeat(withSequence(withTiming(1, { duration: 380 + i * 40, easing: Easing.inOut(Easing.quad) }), withTiming(0.3, { duration: 380 + i * 40, easing: Easing.inOut(Easing.quad) })), -1, false));
    return () => cancelAnimation(h);
  }, [h, i]);
  const st = useAnimatedStyle(() => ({ height: max * h.value }));
  return <Animated.View style={[{ width: 3, borderRadius: 2, backgroundColor: color }, st]} />;
}
function Bars({ color, max = 18 }: { color: string; max?: number }) {
  return (
    <View style={{ height: max, flexDirection: 'row', alignItems: 'center', gap: 3 }}>
      {[0, 1, 2, 3, 4].map((i) => <Bar key={i} i={i} color={color} max={max} />)}
    </View>
  );
}
// A wide soft glow that rises from the bottom edge of the field while listening, bright in the middle and fading out to the sides and up. It swells with how loud you are, and breathes gently when it hears nothing.
function Glow({ level }: { level: { value: number } }) {
  const breath = useSharedValue(0);
  useEffect(() => { breath.value = withRepeat(withSequence(withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 1200, easing: Easing.inOut(Easing.quad) })), -1, false); return () => cancelAnimation(breath); }, [breath]);
  const st = useAnimatedStyle(() => {
    const a = Math.max(level.value, breath.value * 0.3);
    return { opacity: 0.45 + 0.55 * a, transform: [{ scaleX: 0.8 + 0.25 * a }, { scaleY: 0.55 + 0.75 * a }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: -16, right: -16, bottom: 0, height: 96, transformOrigin: 'bottom' } as never, st]}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="listenGlow" cx="50" cy="100" rx="50" ry="100" fx="50" fy="100" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={c.btn} stopOpacity="0.95" />
            <Stop offset="0.3" stopColor={c.btn} stopOpacity="0.55" />
            <Stop offset="0.65" stopColor={c.btn} stopOpacity="0.14" />
            <Stop offset="1" stopColor={c.btn} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#listenGlow)" />
      </Svg>
    </Animated.View>
  );
}
let recent: string[] = []; // what you opened last, newest first, kept while the app is open

function Mark({ text, t, style }: { text: string; t: string; style: object }) {
  const i = t ? text.toLowerCase().indexOf(t) : -1;
  if (i < 0) return <Text numberOfLines={1} style={style}>{text}</Text>;
  return (
    <Text numberOfLines={1} style={style}>
      {text.slice(0, i)}
      <Text style={{ color: c.accent }}>{text.slice(i, i + t.length)}</Text>
      {text.slice(i + t.length)}
    </Text>
  );
}

function Row({ h, t, onOpen }: { h: Hit; t: string; onOpen: () => void }) {
  const Icon = h.kind === 'chat' ? MessageSquare : h.kind === 'request' ? ClipboardList : h.diet ? Utensils : Dumbbell;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={h.title + ', ' + h.sub} onPress={onOpen} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 12, borderRadius: 20, backgroundColor: c.surface, opacity: pressed ? 0.85 : 1 })}>
      {h.avatar ? <Avatar name={h.avatar} size={40} /> : (
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}><Icon size={20} color={c.ink} /></View>
      )}
      <View style={{ flex: 1 }}>
        <Mark text={h.title} t={t} style={{ fontFamily: font.geist600, fontSize: 15.5, lineHeight: 22, color: c.ink }} />
        <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 18, color: h.tone === 'warn' ? c.amber : c.muted }}>{h.sub}</Text>
      </View>
    </Pressable>
  );
}

// The picture for a search with no results: a short list of empty rows and a magnifying glass looking over it, with nothing found in the lens.
function NoResultsArt() {
  const line = '#3A4250';
  const row = (y: number, w1: number, w2: number) => (
    <>
      <Rect x={20} y={y} width={156} height={30} rx={12} fill={c.bg} stroke={line} strokeWidth={1.5} strokeDasharray="4 5" />
      <Circle cx={37} cy={y + 15} r={8} fill={c.card} stroke={line} strokeWidth={1.5} />
      <Rect x={53} y={y + 8} width={w1} height={5} rx={2.5} fill={line} />
      <Rect x={53} y={y + 17} width={w2} height={5} rx={2.5} fill={c.card} />
    </>
  );
  return (
    <Svg width={200} height={150} viewBox="0 0 200 150" accessible={false} importantForAccessibility="no-hide-descendants">
      <Circle cx={100} cy={78} r={68} fill={c.btn} opacity={0.07} />
      {row(14, 70, 44)}
      {row(52, 56, 70)}
      {row(90, 80, 36)}
      <Circle cx={142} cy={88} r={30} fill={c.bg} fillOpacity={0.88} stroke={c.accent} strokeWidth={4} />
      <Line x1={164} y1={110} x2={184} y2={130} stroke={c.accent} strokeWidth={6} strokeLinecap="round" />
      <Line x1={131} y1={88} x2={153} y2={88} stroke={c.accent} strokeWidth={3.5} strokeLinecap="round" />
    </Svg>
  );
}

export default function SearchPage() {
  const ins = useSafeAreaInsets();
  const { items } = useNotifs();
  const [q, setQ] = useState('');
  const [scope, setScope] = useState<'all' | Kind>('all');
  const [hint, setHint] = useState(0);
  const [, bump] = useState(0);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [listening, setListening] = useState(false);
  const level = useSharedValue(0); // how loud you are, 0 to 1
  useEffect(() => {
    if (!Speech) return;
    const subs = [
      Speech.addListener('result', (e) => { const w = e.results[0]?.transcript; if (w) { setQ(w); setScope('all'); } }),
      Speech.addListener('volumechange', (e) => { level.value = withTiming(Math.max(0, Math.min(1, e.value / 8)), { duration: 100 }); }),
      Speech.addListener('end', () => { setListening(false); haptic.pick(); }),
      Speech.addListener('error', () => setListening(false)),
    ];
    return () => { subs.forEach((x) => x.remove()); Speech?.abort(); };
  }, []);
  // On the web the speech package gives no volume, so the loudness comes from the microphone directly.
  useEffect(() => {
    if (!listening) { level.value = withTiming(0, { duration: 200 }); return; }
    if (Platform.OS !== 'web') return;
    type Ctx = { createAnalyser: () => { fftSize: number; frequencyBinCount: number; getByteTimeDomainData: (a: Uint8Array) => void }; createMediaStreamSource: (s: unknown) => { connect: (n: unknown) => void }; close: () => void };
    const g = globalThis as unknown as { navigator?: { mediaDevices?: { getUserMedia: (c: { audio: boolean }) => Promise<{ getTracks: () => { stop: () => void }[] }> } }; AudioContext?: new () => Ctx; webkitAudioContext?: new () => Ctx; requestAnimationFrame: (f: () => void) => number; cancelAnimationFrame: (n: number) => void };
    const AC = g.AudioContext ?? g.webkitAudioContext;
    if (!AC || !g.navigator?.mediaDevices) return;
    let stop = false;
    let raf = 0;
    let ctx: Ctx | undefined;
    let stream: { getTracks: () => { stop: () => void }[] } | undefined;
    g.navigator.mediaDevices.getUserMedia({ audio: true }).then((st) => {
      if (stop) { st.getTracks().forEach((t) => t.stop()); return; }
      stream = st;
      ctx = new AC();
      const an = ctx.createAnalyser();
      an.fftSize = 256;
      ctx.createMediaStreamSource(st).connect(an);
      const buf = new Uint8Array(an.frequencyBinCount);
      const tick = () => {
        an.getByteTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) { const d = (buf[i] - 128) / 128; sum += d * d; }
        level.value = withTiming(Math.min(1, Math.sqrt(sum / buf.length) * 6), { duration: 80 });
        raf = g.requestAnimationFrame(tick);
      };
      tick();
    }).catch(() => undefined);
    return () => { stop = true; g.cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); ctx?.close(); };
  }, [listening, level]);
  const [note, setNote] = useState('');
  const listen = async () => {
    if (!Speech) {
      // Expo Go has no speech module: say so, and leave the keyboard's own microphone to do it
      input.current?.focus();
      setNote('Voice search needs the development build. For now, use the microphone on your keyboard.');
      setTimeout(() => setNote(''), 5000);
      return;
    }
    if (listening) { Speech.stop(); return; }
    const ok = await Speech.requestPermissionsAsync();
    if (!ok.granted) { input.current?.focus(); setNote('Allow the microphone for YourPal+ in Settings to search by voice.'); setTimeout(() => setNote(''), 5000); return; }
    setListening(true);
    haptic.open();
    Speech.start({ lang: 'en-IN', interimResults: true, volumeChangeEventOptions: { enabled: true, intervalMillis: 100 } });
  };
  const hints = ['Search "' + (members[0]?.name.split(' ')[0] ?? 'Aarav') + '"', 'Search "' + (plans[0]?.name ?? 'Fat loss') + '"', 'Search a goal, "' + (members[0]?.goal ?? 'Lose 6 kg') + '"'];
  useEffect(() => { const i = setInterval(() => setHint((n) => (n + 1) % 3), 2800); return () => clearInterval(i); }, []);
  const ALL = useMemo<Hit[]>(() => {
    const out = [...STATIC];
    items.forEach((n) => {
      const kind = n.kind === 'message' ? 'chat' : n.kind === 'request' ? 'request' : null;
      if (!kind) return;
      out.push({ key: 'n' + n.id, kind, route: n.route, title: n.name ?? n.title, sub: n.sub, avatar: n.name, text: (n.name ?? '') + ' ' + n.title + ' ' + n.sub });
    });
    return out;
  }, [items]);
  const t = q.trim().toLowerCase();
  const found = t ? ALL.filter((h) => h.text.toLowerCase().includes(t)) : [];
  const count = (k: 'all' | Kind) => (k === 'all' ? found.length : found.filter((h) => h.kind === k).length);
  const shown = found.filter((h) => scope === 'all' || h.kind === scope);
  const suggested = ALL.filter((h) => h.kind === 'member').slice(0, 8);
  const topPlans = ALL.filter((h) => h.kind === 'plan').slice(0, 4);
  const recents = recent.map((k) => ALL.find((h) => h.key === k)).filter(Boolean) as Hit[];
  const open = (h: Hit) => { haptic.open(); recent = [h.key, ...recent.filter((k) => k !== h.key)].slice(0, 6); router.push(h.route as never); };
  const back = () => (router.canGoBack() ? router.back() : router.navigate('/dashboard' as never));
  const head = (label: string) => (
    <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, letterSpacing: 0.6, color: c.muted, marginTop: 12, paddingHorizontal: 2 }}>{label.toUpperCase()}</Text>
  );
  const grp = (k: Kind, label: string) => {
    const l = shown.filter((h) => h.kind === k);
    return l.length ? <>{head(label + ' ' + l.length)}{l.map((h) => <Row key={h.key} h={h} t={t} onOpen={() => open(h)} />)}</> : null;
  };

  return (
    <Pressable accessible={false} onPress={Keyboard.dismiss} style={{ flex: 1, backgroundColor: c.bg, paddingTop: ins.top + 8, paddingHorizontal: 16 }}>
      <GlassBtn label="Back" onPress={back}><ArrowLeft size={20} color={c.ink} /></GlassBtn>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20, paddingBottom: 12 }}>
        {listening ? <Glow level={level} /> : null}
        <Search size={22} color={c.muted} strokeWidth={1.75} />
        <View style={{ flex: 1, minWidth: 0, justifyContent: 'center' }}>
        {listening && !q ? (
          <View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Bars color={c.accent} />
            <Text style={{ fontFamily: font.geist400, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: c.muted }}>Listening, speak now</Text>
          </View>
        ) : null}
        <TextInput
          ref={input}
          autoFocus
          value={q}
          onChangeText={(v) => { setQ(v); setScope('all'); }}
          placeholder={listening ? '' : hints[hint]}
          placeholderTextColor={c.muted}
          selectionColor={c.accent}
          cursorColor={c.accent}
          accessibilityLabel="Search"
          returnKeyType="search"
          onSubmitEditing={() => Keyboard.dismiss()}
          style={{ fontFamily: font.geist400, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: c.ink, paddingVertical: 4, outlineStyle: 'none' } as never}
        />
        </View>
        {listening ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Stop listening" hitSlop={8} onPress={listen} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.accentFill, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: c.accent }} />
          </Pressable>
        ) : q ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={10} onPress={() => setQ('')} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c.surface3, alignItems: 'center', justifyContent: 'center' }}>
            <X size={15} color={c.ink} />
          </Pressable>
        ) : (
          <Pressable accessibilityRole="button" accessibilityLabel="Search by voice" hitSlop={8} onPress={listen} style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }}>
            <Mic size={22} color={c.muted} strokeWidth={1.75} />
          </Pressable>
        )}
      </View>
      {note ? <Text accessibilityLiveRegion="polite" style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.amber, paddingBottom: 8 }}>{note}</Text> : null}
      {t && found.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" accessibilityRole="tablist" style={{ flexGrow: 0, marginHorizontal: -16 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 24 }}>
          {SCOPES.map((x) => (
            <Pressable key={x.key} accessibilityRole="tab" accessibilityState={{ selected: scope === x.key }} onPress={() => { haptic.pick(); setScope(x.key); }} style={{ minHeight: 44, justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: scope === x.key ? c.accent : 'transparent' }}>
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 21, color: scope === x.key ? c.ink : c.muted }}>{x.label + ' ' + count(x.key)}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ paddingTop: 8, paddingBottom: 60, paddingHorizontal: 16, gap: 8 }}>
        {!t ? (
          <>
            {recents.length ? (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, paddingHorizontal: 2 }}>
                  <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 19, letterSpacing: 0.6, color: c.muted }}>RECENT</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel="Clear recent" hitSlop={12} onPress={() => { recent = []; bump((n) => n + 1); }}><Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.accent }}>Clear</Text></Pressable>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8, paddingTop: 4 }}>
                  {recents.map((h) => {
                    const RI = h.kind === 'chat' ? MessageSquare : h.kind === 'request' ? ClipboardList : h.diet ? Utensils : Dumbbell;
                    return (
                      <Pressable key={h.key} accessibilityRole="button" accessibilityLabel={h.title} onPress={() => open(h)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: h.avatar ? 8 : 14, paddingRight: 16, borderRadius: 22, borderWidth: 1, borderColor: c.line }}>
                        {h.avatar ? <Avatar name={h.avatar} size={28} /> : <RI size={16} color={c.muted} />}
                        <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.ink, maxWidth: 160 }}>{h.title}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </>
            ) : null}
            {head('Suggested members')}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="always" style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 16, paddingTop: 6 }}>
              {suggested.map((h) => (
                <Pressable key={h.key} accessibilityRole="button" accessibilityLabel={h.title} onPress={() => open(h)} style={({ pressed }) => ({ width: 72, alignItems: 'center', gap: 8, opacity: pressed ? 0.7 : 1 })}>
                  <Avatar name={h.title} size={72} />
                  <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.ink }}>{h.title.split(' ')[0]}</Text>
                </Pressable>
              ))}
            </ScrollView>
            {head('Plans to start with')}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 4 }}>
              {topPlans.map((h) => {
                const PI = h.diet ? Utensils : Dumbbell;
                return (
                  <Pressable key={h.key} accessibilityRole="button" accessibilityLabel={h.title} onPress={() => open(h)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, borderRadius: 22, borderWidth: 1, borderColor: c.line }}>
                    <PI size={16} color={c.muted} />
                    <Text style={{ fontFamily: font.geist500, fontSize: 15, lineHeight: 21, color: c.ink }}>{h.title}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : !found.length ? (
          <View accessible accessibilityLabel="No results" style={{ alignItems: 'center', gap: 10, paddingTop: 64, paddingHorizontal: 24 }}>
            <NoResultsArt />
            <Text style={{ fontFamily: font.geist400, fontSize: 24, lineHeight: 32, letterSpacing: -0.8, color: c.ink, textAlign: 'center' }}>{'No results for "' + q.trim() + '"'}</Text>
            <Text style={{ fontFamily: font.geist400, fontSize: fontSizes.md, lineHeight: 23, color: c.muted, textAlign: 'center' }}>Try a member's name, a goal, a plan or a message.</Text>
          </View>
        ) : (
          <>{grp('member', 'Members')}{grp('plan', 'Plans')}{grp('chat', 'Chat')}{grp('request', 'Requests')}</>
        )}
      </ScrollView>
    </Pressable>
  );
}
