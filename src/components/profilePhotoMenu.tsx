import { Camera, ImageIcon, Trash2 } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { setProfilePhoto, useProfilePhoto } from '@/state/profilePhoto';
import { useStore } from '@/state/store';
import { haptic } from '@/ui/haptic';
import type { MenuItem } from '@/ui/ContextMenu';

// The rows of the camera menu on the profile photo: take a photo or choose one, and remove it when there is one.
export function useProfilePhotoItems(close: () => void): MenuItem[] {
  const { showToast } = useStore();
  const photo = useProfilePhoto();
  const pick = async (src: 'camera' | 'library') => {
    close();
    try {
      let r: ImagePicker.ImagePickerResult;
      if (src === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) { showToast('Allow camera access in Settings to take a photo'); return; }
        r = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.8 });
      } else {
        r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
      }
      if (!r.canceled && r.assets[0]) { setProfilePhoto(r.assets[0].uri); haptic.pick(); showToast('Photo updated'); }
    } catch {
      showToast(src === 'camera' ? 'The camera is not available here' : 'Could not open the library');
    }
  };
  const items: MenuItem[] = [
    { label: 'Take a photo', Icon: Camera, onPress: () => { pick('camera'); } },
    { label: 'Choose from library', Icon: ImageIcon, onPress: () => { pick('library'); } },
  ];
  if (photo) items.push({ label: 'Remove photo', Icon: Trash2, danger: true, dividerBefore: true, onPress: () => { close(); setProfilePhoto(null); showToast('Photo removed'); } });
  return items;
}
