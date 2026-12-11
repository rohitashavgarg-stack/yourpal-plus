import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Trash2 } from 'lucide-react-native';
import { c, font, fontSizes, radii } from '@/theme/tokens';
import { useStore } from '@/state/store';
import { Button } from '@/ui/primitives';
import { Sheet, SheetTitle } from '@/ui/Overlays';

// Manage account: a sheet from the bottom of Profile with one action, Delete account. Deleting cannot be undone, so the row opens a
// second step that says what goes, and the account is removed only when it is confirmed there.
// The sample app has no account behind it: confirming signs the trainer out.
export function ManageAccountSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { showToast } = useStore();
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { if (!visible) setConfirm(false); }, [visible]);
  const remove = () => {
    onClose();
    showToast('Your account was deleted');
    router.replace('/sign-in');
  };
  return (
    <Sheet visible={visible} onClose={onClose}>
      {confirm ? (
        <View style={{ paddingHorizontal: 16, paddingBottom: 8, gap: 16 }}>
          <SheetTitle title="Delete your account?" sub="This removes your account and all your data. It cannot be undone." />
          <View style={{ gap: 10 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Delete account" onPress={remove} style={({ pressed }) => ({ height: 52, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? 'rgba(255,122,112,0.28)' : 'rgba(255,122,112,0.18)' })}>
              <Text style={{ fontFamily: font.geist600, fontSize: 15, lineHeight: 20, color: c.red }}>Delete account</Text>
            </Pressable>
            <Button kind="dark" label="Keep my account" onPress={() => setConfirm(false)} />
          </View>
        </View>
      ) : (
        <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
          <SheetTitle title="Manage account" onClose={onClose} />
          <Pressable accessibilityRole="button" accessibilityLabel="Delete account. Permanently removes your account and data" onPress={() => setConfirm(true)} style={{ minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ width: 48, height: 48, borderRadius: radii.md, backgroundColor: 'rgba(255,122,112,0.14)', alignItems: 'center', justifyContent: 'center' }}>
              <Trash2 size={22} color={c.red} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: font.geist600, fontSize: fontSizes.basePlus, lineHeight: 22, color: c.red }}>Delete account</Text>
              <Text style={{ fontFamily: font.geist400, fontSize: fontSizes.md, lineHeight: 20, color: c.muted }}>Permanently removes your account and data</Text>
            </View>
          </Pressable>
        </View>
      )}
    </Sheet>
  );
}
