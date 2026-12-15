import type React from 'react';
import type { MenuItem } from '@/ui/ContextMenu';

// Web and Android: there is no system menu to open, so callers keep their own button and the ContextMenu popup. The iOS version is in NativeMenu.ios.tsx.
export const hasNativeMenu = false;
export function NativeMenu(_props: { items: MenuItem[]; width?: number; height?: number; children: React.ReactNode }): React.ReactElement | null {
  return null;
}
