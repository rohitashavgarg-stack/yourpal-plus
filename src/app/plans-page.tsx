import React from 'react';
import { PlansScreen } from '@/app/(tabs)/plans';
import { NavHideProvider } from '@/ui/navHide';

// The new version of Plans: opened from the bar as its own page. It has its own scroll-to-shrink state for its bar.
export default function PlansPage() {
  return (
    <NavHideProvider>
      <PlansScreen page />
    </NavHideProvider>
  );
}
