import React from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFonts } from 'expo-font';
import { Outfit_500Medium, Outfit_600SemiBold } from '@expo-google-fonts/outfit';
import { Anton_400Regular } from '@expo-google-fonts/anton';
import { Geist_400Regular, Geist_500Medium, Geist_600SemiBold } from '@expo-google-fonts/geist';
import { c } from '@/theme/tokens';
import { StoreProvider } from '@/state/store';
import { Toast } from '@/ui/Overlays';
import { Sheets } from '@/components/Sheets';
import { DraftJobBar } from '@/components/DraftJobBar';
import { WebFrame } from '@/web/WebFrame';

export default function RootLayout() {
  const [loaded] = useFonts({
    Anton_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Geist_400Regular,
    Geist_500Medium,
    Geist_600SemiBold,
  });
  if (!loaded) return <View style={{ flex: 1, backgroundColor: c.bg }} />;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#050506' }}>
      <SafeAreaProvider style={{ flex: 1, width: '100%' }}>
        <StoreProvider>
          <WebFrame>
          <View style={{ flex: 1, width: '100%', maxWidth: 430, alignSelf: 'center', backgroundColor: c.bg }}>
          <StatusBar style="light" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg }, animation: 'fade_from_bottom' }}>
            <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
            <Stack.Screen name="member/[id]" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="thread/[id]" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="plan/[id]" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="plans-page" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="search" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="new-plan" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="profile" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="attendance/[m]" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="profile/[page]" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="library" options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="assess" options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="reassess" options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="activity/[kind]" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="food-detail" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="exercise-detail" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="plan-details" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="list/[kind]" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="photo" options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
            <Stack.Screen name="streak/[m]" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="badges/[m]" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="muscles/[m]" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="home-list/[k]" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="prs/[m]" options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="foods" options={{ animation: 'slide_from_bottom' }} />
          </Stack>
          <Sheets />
          <DraftJobBar />
          <Toast />
          </View>
          </WebFrame>
        </StoreProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
