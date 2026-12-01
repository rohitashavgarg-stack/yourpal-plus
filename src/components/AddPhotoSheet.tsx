import React, { useEffect, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera, ChevronRight, ImageIcon } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { Button } from '@/ui/primitives';
import { Sheet, SheetTitle } from '@/ui/Overlays';
import { addMemberPhoto } from '@/state/memberPhotos';
import { useStore } from '@/state/store';
import { haptic } from '@/ui/haptic';

const POSES = ['Front', 'Side', 'Back', 'Other'];

// The trainer adds a photo of a member from the trainer app: take it with the camera or choose one, say which pose it is, save. It joins the member's progress pictures.
export function AddPhotoSheet({ visible, onClose, memberId, name, pose: poseIn }: { visible: boolean; onClose: () => void; memberId: string; name: string; pose?: string }) {
  const { showToast } = useStore();
  const [uri, setUri] = useState<string | null>(null);
  const [pose, setPose] = useState(poseIn ?? 'Front');
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (visible) { setUri(null); setErr(null); setPose(poseIn ?? 'Front'); } }, [visible, poseIn]);

  const pick = async (src: 'camera' | 'library') => {
    setErr(null);
    try {
      if (src === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) { setErr('Allow camera access in Settings to take a photo, or choose one from the library.'); return; }
        const r = await ImagePicker.launchCameraAsync({ quality: 0.7 });
        if (!r.canceled && r.assets[0]) setUri(r.assets[0].uri);
      } else {
        const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
        if (!r.canceled && r.assets[0]) setUri(r.assets[0].uri);
      }
    } catch {
      setErr(src === 'camera' ? 'The camera is not available here. Choose a photo from the library instead.' : 'Could not open the library. Try again.');
    }
  };
  const save = () => {
    if (!uri) return;
    addMemberPhoto(memberId, { pose, uri });
    showToast('Photo added to ' + name + '’s pictures');
    onClose();
  };
  const Row = ({ Icon, title, sub, onPress }: { Icon: React.ComponentType<{ size?: number; color?: string }>; title: string; sub: string; onPress: () => void }) => (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={({ pressed }) => ({ minHeight: 72, borderRadius: 20, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: pressed ? c.surface3 : c.surface2 })}>
      <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: c.accentFill, alignItems: 'center', justifyContent: 'center' }}><Icon size={22} color={c.accent} /></View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{title}</Text>
        <Text style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{sub}</Text>
      </View>
      <ChevronRight size={18} color={c.muted} />
    </Pressable>
  );
  return (
    <Sheet visible={visible} onClose={onClose}>
      <SheetTitle title={'Add a photo of ' + name} sub="It goes in their progress pictures, marked as added by you." onClose={onClose} />
      <View style={{ paddingHorizontal: 16, paddingBottom: 24, gap: 12 }}>
        {uri ? (
          <>
            <Image source={{ uri }} resizeMode="cover" accessibilityLabel="The photo you picked" style={{ width: '100%', height: 230, borderRadius: 20, backgroundColor: c.surface2 }} />
            <View accessibilityRole="radiogroup" accessibilityLabel="Pose" style={{ flexDirection: 'row', gap: 8 }}>
              {POSES.map((p) => {
                const on = p === pose;
                return (
                  <Pressable key={p} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => { haptic.pick(); setPose(p); }} style={{ flex: 1, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.white : c.surface2 }}>
                    <Text style={{ fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: on ? c.dark : c.ink }}>{p}</Text>
                  </Pressable>
                );
              })}
            </View>
            <Button label="Save photo" kind="white" height={54} onPress={save} />
            <Pressable accessibilityRole="button" accessibilityLabel="Choose another photo" onPress={() => setUri(null)} hitSlop={8} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center' }}>
              <Text style={{ fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>Choose another</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Row Icon={Camera} title="Take a photo" sub="Use the camera now" onPress={() => pick('camera')} />
            <Row Icon={ImageIcon} title="Choose from library" sub="Pick one you already have" onPress={() => pick('library')} />
          </>
        )}
        {err ? <Text style={{ fontFamily: font.geist500, fontSize: 13, lineHeight: 19, color: c.amber }}>{err}</Text> : null}
      </View>
    </Sheet>
  );
}
