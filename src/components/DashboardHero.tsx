import React from 'react';
import { Image, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { c } from '@/theme/tokens';

// The top of the dashboard: a picture behind the header that fades into the page. The title of the first section sits on its fade.
// bleed is the height of the header, so the picture runs behind it.
export function DashboardHero({ bleed }: { bleed: number }) {
  const [w, setW] = React.useState(0);
  const h = bleed + 140;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ marginHorizontal: -16, marginTop: -bleed, height: h, overflow: 'hidden' }}>
      {w > 0 ? <Image accessibilityIgnoresInvertColors accessibilityLabel="A member squatting in a gym at sunset" source={require('../../assets/dashboard-hero.webp')} resizeMode="cover" style={{ position: 'absolute', left: 0, top: -Math.round(w * 0.05), width: w, height: w }} /> : null}
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(8,10,16,0.3)' }} />
      <LinearGradient pointerEvents="none" colors={['rgba(8,10,16,0.7)', 'rgba(8,10,16,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: bleed }} />
      <LinearGradient pointerEvents="none" colors={[c.bg + '00', c.bg]} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 110 }} />
    </View>
  );
}
