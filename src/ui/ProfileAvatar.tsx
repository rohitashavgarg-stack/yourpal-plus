import React from 'react';
import { Image, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { c, font } from '@/theme/tokens';
import { useProfilePhoto } from '@/state/profilePhoto';

// The trainer's own avatar: a blue to violet gradient with a soft inner highlight and a thin light ring, initials in white.
// A small green dot shows the trainer is on duty.
export function ProfileAvatar({ initials, size = 44, online = false, squircle = false }: { initials: string; size?: number; online?: boolean; squircle?: boolean }) {
  const photo = useProfilePhoto();
  const r = squircle ? size * 0.3 : size / 2;
  const dot = Math.max(10, size * 0.22);
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ width: size, height: size, borderRadius: r, overflow: 'hidden' }}>
        {photo ? <Image source={{ uri: photo }} resizeMode="cover" accessibilityLabel="Your profile photo" style={{ width: size, height: size }} /> : <LinearGradient colors={['#7FA6FF', '#4D6FEA', '#8C5CF0']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <LinearGradient pointerEvents="none" colors={['rgba(255,255,255,0.35)', 'rgba(255,255,255,0)']} start={{ x: 0.2, y: 0 }} end={{ x: 0.6, y: 0.7 }} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} />
          <Text style={{ fontFamily: font.geist600, fontSize: size * 0.36, lineHeight: size * 0.48, letterSpacing: -0.3, color: '#FFFFFF' }}>{initials}</Text>
        </LinearGradient>}
      </View>
      {online ? <View style={{ position: 'absolute', right: squircle ? -dot * 0.2 : 0, bottom: squircle ? -dot * 0.2 : 0, width: dot, height: dot, borderRadius: dot / 2, backgroundColor: c.good, borderWidth: 2, borderColor: c.bg }} /> : null}
    </View>
  );
}
