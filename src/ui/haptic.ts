import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

// Phone haptics for the glass popups and menus. On the web they do nothing, and a phone without a haptic engine is ignored.
const run = (fn: () => Promise<void>) => { if (Platform.OS === 'web') return; try { void fn().catch(() => undefined); } catch { /* no haptics */ } };
export const haptic = {
  /** the glass opens */ open: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  /** the glass folds back */ close: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** a row in a menu is picked */ pick: () => run(() => Haptics.selectionAsync()),
  /** a destructive choice, such as discarding changes */ warn: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
};
