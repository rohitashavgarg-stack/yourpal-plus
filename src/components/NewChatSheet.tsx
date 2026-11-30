import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Search, X } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { useRepo } from '@/state/store';
import { Avatar } from '@/ui/primitives';
import { Sheet } from '@/ui/Overlays';
import { LinearGradient } from 'expo-linear-gradient';
import { ProgressiveBlur } from '@/ui/Glass';

const HEAD = 100; // the floating header: buttons and the Suggested label

const Round = ({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) => (
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
    {children}
  </Pressable>
);

// "Start Chat": a bottom sheet with a round close button, a centred title and a round search button. Search turns the title into a search field.
// Below it, the trainer's members as flat rows: a photo, the name (with a time pill when a chat is open) and a quiet line.
export function NewChatSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { members, threads } = useRepo();
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const n = q.trim().toLowerCase();
  const list = n ? members.filter((m) => m.name.toLowerCase().includes(n)) : members;
  const close = () => { setQ(''); setSearching(false); onClose(); };
  return (
    <Sheet visible={visible} onClose={close} full>
      <View style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ paddingTop: HEAD, paddingBottom: 24 }}>
        {list.map((m) => {
          const t = threads.find((x) => x.memberId === m.id);
          return (
            <Pressable key={m.id} accessibilityRole="button" accessibilityLabel={(t ? 'Open chat with ' : 'Start a chat with ') + m.name} onPress={() => { close(); router.push(('/thread/' + m.id) as never); }} style={{ minHeight: 64, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Avatar name={m.name} size={44} />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text numberOfLines={1} style={{ fontFamily: font.geist500, fontSize: 17, lineHeight: 24, color: c.ink, flexShrink: 1 }}>{m.name}</Text>
                  {t ? (
                    <View style={{ height: 20, borderRadius: 10, paddingHorizontal: 8, backgroundColor: c.surface2, justifyContent: 'center' }}>
                      <Text style={{ fontFamily: font.geist500, fontSize: 11.5, lineHeight: 16, color: c.muted }}>{t.time}</Text>
                    </View>
                  ) : null}
                </View>
                <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{m.goal}</Text>
              </View>
            </Pressable>
          );
        })}
        {list.length ? null : <Text style={{ textAlign: 'center', paddingVertical: 30, fontFamily: font.geist400, fontSize: 15, color: c.muted }}>No members found.</Text>}
      </ScrollView>
      <View pointerEvents="box-none" style={{ position: 'absolute', top: 0, left: 0, right: 0 }}>
        <ProgressiveBlur height={HEAD + 36} />
        <LinearGradient pointerEvents="none" colors={['#14161AF2', '#14161AD9', '#14161A00']} locations={[0, 0.62, 1]} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: HEAD + 24 }} />
        {searching ? (
        <View style={{ paddingHorizontal: 16, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, height: 48, borderRadius: 24, backgroundColor: c.surface2, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 }}>
            <Search size={20} color={c.muted} />
            <TextInput autoFocus value={q} onChangeText={setQ} placeholder="Search members" placeholderTextColor={c.muted} accessibilityLabel="Search members" style={{ flex: 1, color: c.ink, fontFamily: font.geist400, fontSize: 16, lineHeight: 22, outlineStyle: 'none' } as never} />
          </View>
          <Round label="Close search" onPress={() => { setQ(''); setSearching(false); }}><X size={20} color={c.ink} /></Round>
        </View>
      ) : (
        <View style={{ paddingHorizontal: 16, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Round label="Close" onPress={close}><X size={20} color={c.ink} /></Round>
          <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 17, lineHeight: 25, color: c.ink }}>Start Chat</Text>
          <Round label="Search members" onPress={() => setSearching(true)}><Search size={20} color={c.ink} /></Round>
        </View>
      )}
      <Text accessibilityRole="header" style={{ marginHorizontal: 16, marginTop: 8, marginBottom: 6, fontFamily: font.geist600, fontSize: 14, lineHeight: 20, color: c.muted }}>Suggested</Text>
      </View>
      </View>
    </Sheet>
  );
}
