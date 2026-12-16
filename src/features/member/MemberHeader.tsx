import React, { useEffect, useState } from 'react';
import { Image, Platform, Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Asset } from 'expo-asset';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { Cake, CalendarCheck, Crown, Dumbbell, Flame, MapPin, Mars, Snowflake, TrendingDown, TrendingUp, Trophy, Venus } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { photos } from '@/mock/photos';
import { genderOf } from '@/mock/activity';
import type { Member } from '@/mock/data';
import { storyFor, type Story } from '@/mock/memberStory';
import { FLAME } from './parts';

// The top of the member page: a rounded picture with two stickers on it (PT member, and the week streak), the name, the check-in line and two chips.
// The cover behind it takes its colour from the picture, so each member's page feels like theirs.
const FALLBACK = ['#5B7CFA', '#C45BAA', '#3FB58F', '#E39A4A', '#8B6FD6', '#4AA3C9'];
const hashOf = (t: string) => { let h = 0; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const hex = (n: number) => Math.round(n).toString(16).padStart(2, '0');

// The main colour of the picture. On the web the picture is drawn small and its colours are averaged (weighted towards the stronger ones); on a phone, and until the picture has loaded, a steady colour for the member shows.
export function usePictureTint(name: string, id: string) {
  const [tint, setTint] = useState(FALLBACK[hashOf(id) % FALLBACK.length]);
  useEffect(() => {
    setTint(FALLBACK[hashOf(id) % FALLBACK.length]);
    if (Platform.OS !== 'web') return;
    const src = photos[name];
    if (!src) return;
    const uri = typeof src === 'number' ? Asset.fromModule(src).uri : (src as { uri?: string }).uri;
    const Img = (globalThis as unknown as { Image?: new () => HTMLImageElement }).Image;
    const doc = (globalThis as unknown as { document?: Document }).document;
    if (!uri || !Img || !doc) return;
    const img = new Img();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const cv = doc.createElement('canvas');
        cv.width = 12; cv.height = 12;
        const cx = cv.getContext('2d');
        if (!cx) return;
        cx.drawImage(img, 0, 0, 12, 12);
        const d = cx.getImageData(0, 0, 12, 12).data;
        let r = 0, g = 0, b = 0, wsum = 0;
        for (let i = 0; i < d.length; i += 4) {
          const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
          const w = 0.05 + (mx - mn) / 255; // strong colours count more than grey ones
          r += d[i] * w; g += d[i + 1] * w; b += d[i + 2] * w; wsum += w;
        }
        if (!wsum) return;
        const lift = (v: number) => Math.min(255, v / wsum * 1.05 + 18);
        setTint('#' + hex(lift(r)) + hex(lift(g)) + hex(lift(b)));
      } catch { /* a picture that cannot be read keeps the steady colour */ }
    };
    img.src = uri;
  }, [name, id]);
  return tint;
}

function Sticker({ children, bg, rot, style }: { children: React.ReactNode; bg: string; rot: number; style: object }) {
  return (
    <View style={[{ position: 'absolute', height: 30, borderRadius: 13, paddingHorizontal: 9, backgroundColor: bg, borderWidth: 3, borderColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', gap: 4, transform: [{ rotate: rot + 'deg' }], shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } }, style]}>
      {children}
    </View>
  );
}

// The week streak as a sticker: a yellow to orange flame with a white cut-out edge and a small shadow, tilted, with the number of weeks in the middle of it.
const FLAME_PATH = 'M29 3c2 11 20 16 20 36 0 14-9 22-21 22S7 53 7 40c0-9 5-14 9-19 1 6 4 9 8 9-2-10-1-20 5-27z';
function LitFlame({ weeks }: { weeks: number }) {
  return (
    <View accessible accessibilityLabel={weeks + ' week streak'} pointerEvents="none" style={{ position: 'absolute', right: -40, top: -6, width: 76, height: 86, transform: [{ rotate: '6deg' }] }}>
      <Svg width={76} height={86} viewBox="-6 -4 68 76" style={{ position: 'absolute', top: 0, left: 0 }}>
        <Defs>
          <SvgGradient id="lo" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFD23F" /><Stop offset="0.55" stopColor="#FFA21A" /><Stop offset="1" stopColor="#FF6A00" /></SvgGradient>
        </Defs>
        <Path d={FLAME_PATH} transform="translate(0 3)" fill="rgba(0,0,0,0.3)" stroke="rgba(0,0,0,0.3)" strokeWidth={6} strokeLinejoin="round" />
        <Path d={FLAME_PATH} fill="#FFFFFF" stroke="#FFFFFF" strokeWidth={6} strokeLinejoin="round" />
        <Path d={FLAME_PATH} fill="url(#lo)" />
      </Svg>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 36, alignItems: 'center' }}>
        <Text style={{ fontFamily: font.display, fontSize: 26, lineHeight: 32, color: '#FFFFFF', textShadowColor: 'rgba(150,50,0,0.5)', textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } }}>{weeks}</Text>
      </View>
    </View>
  );
}

const FlameArt = () => (
  <Svg width={64} height={74} viewBox="0 0 56 64" style={{ position: 'absolute', top: 0, left: 4 }}>
    <Defs>
      <SvgGradient id="fo" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FF7A45" /><Stop offset="1" stopColor="#E5301F" /></SvgGradient>
      <SvgGradient id="fi" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFF1E8" /><Stop offset="1" stopColor="#FFC9B0" /></SvgGradient>
    </Defs>
    <Path d="M29 3c2 11 20 16 20 36 0 14-9 22-21 22S7 53 7 40c0-9 5-14 9-19 1 6 4 9 8 9-2-10-1-20 5-27z" fill="url(#fo)" />
    <Path d="M28 33c1 6 10 9 10 18 0 7-5 10-10 10s-10-3-10-9c0-4 2-6 5-9 0 3 2 5 4 5-1-6 0-11 1-15z" fill="url(#fi)" />
  </Svg>
);
// The small icon in front of each label under the figures.
const STAT_ICON: Record<string, React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>> = { Streak: Flame, 'PT sessions': CalendarCheck, Visits: MapPin, PRs: Trophy, Workouts: Dumbbell, Lost: TrendingDown, Gained: TrendingUp };


// A figure under the picture: the main number in a soft white to grey gradient, and what comes after a slash (the total) small and grey beside it.
// The gradient is drawn on the web; on a phone the number is plain white until a text mask is added.
function StatValue({ value }: { value: string }) {
  const [main, rest] = value.split('/');
  const grad = Platform.OS === 'web' ? ({ backgroundImage: `linear-gradient(180deg, ${c.ink} 25%, ${c.muted})`, WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent' } as object) : null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', marginBottom: -2, zIndex: 2 }}>
      <Text style={[{ fontFamily: font.display, fontSize: 38, lineHeight: 50, letterSpacing: 0.5, color: c.ink }, grad]}>{main}</Text>
      {rest ? <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 16, color: c.muted, marginLeft: 2 }}>{'/' + rest}</Text> : null}
    </View>
  );
}

const Chip = ({ icon, text }: { icon: React.ReactNode; text: string }) => (
  <View style={{ height: 36, minWidth: 104, borderRadius: 18, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: c.surface2 }}>
    {icon}
    <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.muted }}>{text}</Text>
  </View>
);

// The PT and streak stickers on the picture are off (the same numbers are in the row of figures below). Set to true to bring them back.
const SHOW_STICKERS = false;

export type HeaderStat = { value: string; label: string; onPress?: () => void };

// The profile cover: the member's picture blurred behind, fading into the page; the picture centred with its stickers; the name, the check-in line, two chips,
// then the numbers a trainer checks first, each a big figure over a small label pill.
export function MemberHeader({ m, status, tint, top, stats, centered }: { m: Member; story?: Story; status: { text: string; tone: 'good' | 'warn' | 'mute' }; tint: string; top: number; stats: HeaderStat[]; centered?: boolean }) {
  const photo = photos[m.name];
  const [bad, setBad] = useState(false);
  const female = genderOf(m) === 'Female';
  const ini = m.name.split(' ').map((p) => p[0]).slice(0, 2).join('');
  const sc = status.tone === 'good' ? c.good : status.tone === 'warn' ? c.amber : c.muted;
  const s = storyFor(m, null).streak;
  // centered: the picture, name and details stacked in the middle (a member with nothing yet); otherwise the picture on the left and the details beside it
  const size = centered ? 132 : 104;
  const rad = centered ? 40 : 32;
  return (
    <View style={centered ? { paddingTop: top + 76, paddingHorizontal: 16, alignItems: 'center', gap: 16 } : { paddingTop: top + 76, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <View style={{ width: size, height: size }}>
        <View style={{ width: size, height: size, borderRadius: rad, overflow: 'hidden', backgroundColor: c.avatar }}>
          {photo && !bad ? (
            <Image accessibilityLabel={m.name} source={photo} onError={() => setBad(true)} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
          ) : (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: font.outfit600, fontSize: 44, lineHeight: 56, color: c.ink }}>{ini}</Text></View>
          )}
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: rad, borderWidth: 1.5, borderColor: c.chipLine }} />
        {m.pt ? (
        <View accessible accessibilityLabel="PT member" style={{ position: 'absolute', alignSelf: 'center', bottom: -12, height: 26, paddingHorizontal: 10, borderRadius: 13, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: c.surface2, borderWidth: 2, borderColor: c.bg }}>
          <Svg width={16} height={16} viewBox="0 0 24 24">
            <Defs>
              <SvgGradient id="ptg" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFE08A" /><Stop offset="0.8" stopColor={c.amber} /></SvgGradient>
            </Defs>
            <Path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z" fill="url(#ptg)" stroke="url(#ptg)" strokeWidth={1.8} strokeLinejoin="round" />
            <Path d="M5 21h14" stroke="url(#ptg)" strokeWidth={1.8} strokeLinecap="round" />
          </Svg>
          <Text style={[{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.amber }, Platform.OS === 'web' ? ({ backgroundImage: `linear-gradient(180deg, #FFE08A, ${c.amber} 80%)`, WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent' } as object) : null]}>PT</Text>
        </View>
        ) : null}
        {SHOW_STICKERS && m.pt ? (
          <View accessible accessibilityLabel="PT member" style={{ position: 'absolute', alignSelf: 'center', bottom: -13, height: 28, paddingHorizontal: 12, borderRadius: 14, backgroundColor: c.amber, borderWidth: 2, borderColor: c.bg, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Crown size={14} color={c.dark} fill={c.dark} strokeWidth={1.8} />
            <Text style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.dark }}>PT</Text>
          </View>
        ) : null}
        {SHOW_STICKERS && !s.fresh && s.weeks > 0 ? <LitFlame weeks={s.weeks} /> : null}
        {SHOW_STICKERS && m.pt ? (
          <Sticker bg={c.amber} rot={-7} style={{ left: -14, bottom: -8 }}>
            <Dumbbell size={14} color={c.dark} />
            <Text accessibilityLabel="PT member" style={{ fontFamily: font.geist600, fontSize: 13, lineHeight: 18, color: c.dark }}>PT</Text>
          </Sticker>
        ) : null}
        {SHOW_STICKERS && !s.fresh && s.weeks > 0 ? (
          <View accessible accessibilityLabel={s.weeks + ' week streak' + (s.frozen ? ', frozen' : '')} style={{ position: 'absolute', right: -42, top: -22, width: 72, height: 124, alignItems: 'center', justifyContent: 'flex-end', transform: [{ rotate: '6deg' }] }}>
            {s.frozen ? <Snowflake size={56} color="#8A93A6" style={{ position: 'absolute', top: 0 }} /> : <FlameArt />}
            <Text style={{ fontFamily: font.display, fontSize: 40, lineHeight: 46, color: s.frozen ? '#8A93A6' : '#FF5A36', textShadowColor: 'rgba(255,90,54,0.6)', textShadowRadius: 10, textShadowOffset: { width: 0, height: 0 } }}>{s.weeks}</Text>
          </View>
        ) : null}
      </View>
      <View style={centered ? { alignItems: 'center', gap: 10 } : { flex: 1, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Text accessibilityRole="header" numberOfLines={2} style={{ textAlign: centered ? 'center' : 'left', flexShrink: 1, fontFamily: font.geist600, fontSize: m.name.length > 16 ? 24 : 26, lineHeight: m.name.length > 16 ? 32 : 34, letterSpacing: -0.6, color: c.ink }}>{m.name}</Text>
      </View>
      <View accessible accessibilityLabel={(female ? 'Female' : 'Male') + ', ' + m.age + ' years old'} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {female ? <Venus size={15} color={c.muted} /> : <Mars size={15} color={c.muted} />}
        <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{female ? 'Female' : 'Male'}</Text>
        <View style={{ width: 1, height: 14, backgroundColor: c.line }} />
        <Cake size={15} color={c.muted} />
        <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>{m.age + ' yr'}</Text>
      </View>
      <View accessible accessibilityLabel={status.text} style={{ alignSelf: centered ? 'center' : 'flex-start', height: 28, paddingHorizontal: 12, borderRadius: 14, backgroundColor: c.surface2, borderWidth: 2, borderColor: c.bg, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: sc }} />
        <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 18, color: sc }}>{status.text}</Text>
      </View>
      </View>
      {false && stats.length ? (
        <View style={{ marginTop: 24, alignSelf: 'stretch' }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
          {stats.map((x) => {
             return (
              <Pressable key={x.label} accessibilityRole={x.onPress ? 'button' : undefined} accessibilityLabel={x.label + ', ' + x.value + (x.onPress ? ', open' : '')} onPress={x.onPress} disabled={!x.onPress} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                <StatValue value={x.value} />
                <View style={{ alignSelf: 'stretch', height: 28, borderRadius: 10, paddingHorizontal: 4, backgroundColor: c.surface2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                  {null}
                  <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 10.5, lineHeight: 16, letterSpacing: 0.5, color: c.ink }}>{x.label.toUpperCase()}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
        </View>
      ) : null}
    </View>
  );
}
