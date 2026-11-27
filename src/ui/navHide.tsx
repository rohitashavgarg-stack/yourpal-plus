import React, { createContext, useContext } from 'react';
import { SharedValue, useAnimatedScrollHandler, useSharedValue, withTiming } from 'react-native-reanimated';

// Scrolling down shrinks the floating nav, scrolling up brings it back (same as the member app).
const Ctx = createContext<{ hidden: SharedValue<number> } | null>(null);

export function NavHideProvider({ children }: { children: React.ReactNode }) {
  const hidden = useSharedValue(0);
  return <Ctx.Provider value={{ hidden }}>{children}</Ctx.Provider>;
}
export const useNavHidden = () => useContext(Ctx)?.hidden;

export function useShrinkOnScroll(yOut?: SharedValue<number>) {
  const hidden = useNavHidden();
  const last = useSharedValue(0);
  return useAnimatedScrollHandler({
    onScroll: (e) => {
      const y = e.contentOffset.y;
      // Scrolling down shrinks the nav to its icons; scrolling back up, or being near the top, restores it. The plus button on Plans follows.
      const dy = y - last.value;
      if (hidden) {
        if (y < 30) hidden.value = withTiming(0, { duration: 260 });
        else if (dy > 6 && y > 60) hidden.value = withTiming(1, { duration: 280 });
        else if (dy < -6) hidden.value = withTiming(0, { duration: 260 });
      }
      last.value = y;
      if (yOut) yOut.value = y;
    },
  });
}
