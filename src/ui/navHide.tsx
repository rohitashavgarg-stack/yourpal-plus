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
      // The nav no longer shrinks while scrolling; only the scroll position is reported.
      last.value = y;
      if (yOut) yOut.value = y;
    },
  });
}
