import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';

// The top of the dashboard: a picture behind the header that fades into the page, and under the header one line that opens who is on the floor.
// bleed is the height of the header, so the picture runs behind it.
export function DashboardHero({ bleed, tag, text, onPress }: { bleed: number; tag: string; text: string; onPress?: () => void }) {
  const [w, setW] = React.useState(0);
  const h = bleed + 230;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ marginHorizontal: -16, marginTop: -bleed, height: h, overflow: 'hidden' }}>
      {w > 0 ? <Image accessibilityIgnoresInvertColors accessibilityLabel="A member squatting in a gym at sunset" source={require('../../assets/dashboard-hero.webp')} resizeMode="cover" style={{ position: 'absolute', left: 0, top: -Math.round(w * 0.1), width: w, height: w }} /> : null}
      <LinearGradient pointerEvents="none" colors={['rgba(8,10,16,0.72)', 'rgba(8,10,16,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: bleed + 20 }} />
      <LinearGradient pointerEvents="none" colors={[c.bg + '00', c.bg]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 150 }} />
      <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress ? 'button' : 'header'} accessibilityLabel={tag + ', ' + text} style={{ position: 'absolute', left: 16, bottom: 18, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}>
        <View style={{ height: 24, borderRadius: 12, paddingHorizontal: 12, backgroundColor: 'rgba(76,130,247,0.9)', justifyContent: 'center' }}>
          <Text style={{ fontFamily: font.geist500, fontSize: 12, lineHeight: 16, color: c.white }}>{tag}</Text>
        </View>
        <Text style={{ fontFamily: font.geist500, fontSize: 17, lineHeight: 24, letterSpacing: -0.3, color: c.ink }}>{text}</Text>
        {onPress ? <ArrowRight size={18} color={c.ink} /> : null}
      </Pressable>
    </View>
  );
}
