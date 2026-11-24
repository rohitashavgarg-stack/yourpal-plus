import React from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { useStore } from '@/state/store';
import { Txt } from './primitives';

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
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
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
    </Modal>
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
