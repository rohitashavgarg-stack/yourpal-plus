import React from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { PhoneFrameContext } from '@/web/frameContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { useStore } from '@/state/store';
import { Txt } from './primitives';

// On the web a sheet is laid over its own screen (so inside the phone frame); on a phone it is a Modal.
function Wrap({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  const inFrame = React.useContext(PhoneFrameContext);
  if (Platform.OS === 'web') {
    if (!visible) return null;
    // In the phone frame the sheet is drawn into the frame's own top layer, so it sits above the whole app, tab bar included
    // (a sheet drawn inside its screen would stay under the tab bar). Without the frame it is fixed over the browser window.
    const host = inFrame && typeof document !== 'undefined' ? document.getElementById('phone-overlay-root') : null;
    if (host) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { createPortal } = require('react-dom') as { createPortal: (node: React.ReactNode, el: Element) => React.ReactElement };
      return createPortal(<View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>{children}</View>, host);
    }
    const sheet = <View style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden', zIndex: 400 } as never}>{children}</View>;
    // not in the frame: drawn at the top of the page, so it sits above the tab bar (inside its screen it would stay under it)
    if (!inFrame && typeof document !== 'undefined') {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { createPortal } = require('react-dom') as { createPortal: (node: React.ReactNode, el: Element) => React.ReactElement };
      return createPortal(sheet, document.body);
    }
    return sheet;
  }
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>{children}</Modal>;
}

export function Sheet({
  visible,
  onClose,
  children,
  full,
}: {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  full?: boolean;
}) {
  const ins = useSafeAreaInsets();
  return (
    <Wrap visible={visible} onClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center' }}>
        <Pressable
          accessibilityLabel="Close"
          onPress={onClose}
          style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.4)' } as never}
        />
        <View
          style={{
            width: '100%',
            maxWidth: 430,
            height: full ? '92%' : undefined,
            maxHeight: '92%',
            backgroundColor: '#14161A',
            borderTopLeftRadius: 30,
            borderTopRightRadius: 30,
            borderWidth: 1,
            borderColor: c.line,
            paddingBottom: Math.max(ins.bottom, 16),
          }}
        >
          <View style={{ alignItems: 'center', paddingTop: 10, paddingBottom: 6 }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.2)' }} />
          </View>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Wrap>
  );
}

export function SheetTitle({ title, sub, onClose }: { title: string; sub?: string; onClose?: () => void }) {
  return (
    <View style={{ paddingHorizontal: 16, paddingBottom: 12, flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
      <View style={{ flex: 1 }}>
        <Text accessibilityRole="header" style={{ fontFamily: font.outfit600, fontSize: 22, lineHeight: 29, color: c.ink }}>
          {title}
        </Text>
        {sub ? <Txt variant="sub">{sub}</Txt> : null}
      </View>
      {onClose ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.fill, alignItems: 'center', justifyContent: 'center' }}
        >
          <X size={20} color={c.ink} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function SheetScroll({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 12, gap: 12 }} showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  );
}

export function Toast() {
  const { toast } = useStore();
  const ins = useSafeAreaInsets();
  if (!toast) return null;
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: 16, right: 16, bottom: Math.max(ins.bottom, 12) + 110, alignItems: 'center', zIndex: 100 }}
    >
      <View
        accessibilityLiveRegion="polite"
        style={{ backgroundColor: '#23262D', borderRadius: 22, borderWidth: 1, borderColor: c.line, paddingHorizontal: 18, paddingVertical: 12 }}
      >
        <Txt variant="label">{toast}</Txt>
      </View>
    </View>
  );
}
