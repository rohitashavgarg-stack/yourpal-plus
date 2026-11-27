import React, { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { MessageSquarePlus, Search } from 'lucide-react-native';
import { c, font } from '@/theme/tokens';
import { useRepo } from '@/state/store';
import { Avatar } from '@/ui/primitives';
import { Sheet } from '@/ui/Overlays';

// "Start a conversation": a bottom drawer with the trainer's members. One that already has a chat shows an Open chat tag; tapping a member opens their chat.
export function NewChatSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { members, threads } = useRepo();
  const [q, setQ] = useState('');
  const n = q.trim().toLowerCase();
  const list = n ? members.filter((m) => m.name.toLowerCase().includes(n)) : members;
  const close = () => { setQ(''); onClose(); };
  return (
    <Sheet visible={visible} onClose={close} expandable>
      <View style={{ paddingHorizontal: 16, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' }}>
          <MessageSquarePlus size={26} color={c.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: 20, lineHeight: 27, color: c.ink }}>Start a conversation</Text>
          <Text style={{ fontFamily: font.geist400, fontSize: 14, lineHeight: 20, color: c.muted }}>Choose a member to start chatting</Text>
        </View>
      </View>
      <View style={{ marginHorizontal: 16, height: 52, borderRadius: 26, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 12 }}>
        <Search size={20} color={c.muted} />
        <TextInput value={q} onChangeText={setQ} placeholder="Search members" placeholderTextColor="#B4BBC8" accessibilityLabel="Search members" style={{ flex: 1, color: c.ink, fontFamily: font.geist400, fontSize: 16, lineHeight: 22, outlineStyle: 'none' } as never} />
      </View>
      <Text style={{ marginHorizontal: 16, marginTop: 16, marginBottom: 10, fontFamily: font.geist500, fontSize: 14, lineHeight: 20, color: c.muted }}>Your assigned members</Text>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 12, gap: 10 }}>
        {list.map((m) => {
          const has = threads.some((t) => t.memberId === m.id);
          return (
            <Pressable key={m.id} accessibilityRole="button" accessibilityLabel={(has ? 'Open chat with ' : 'Start a chat with ') + m.name} onPress={() => { close(); router.push(('/thread/' + m.id) as never); }} style={{ minHeight: 68, borderRadius: 20, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Avatar name={m.name} size={44} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ fontFamily: font.geist600, fontSize: 16, lineHeight: 22, color: c.ink }}>{m.name}</Text>
                <Text numberOfLines={1} style={{ fontFamily: font.geist400, fontSize: 13, lineHeight: 19, color: c.muted }}>{m.goal}</Text>
              </View>
              {has ? (
                <View style={{ height: 30, borderRadius: 15, paddingHorizontal: 12, backgroundColor: c.surface2, justifyContent: 'center' }}>
                  <Text style={{ fontFamily: font.geist600, fontSize: 13, color: c.accent }}>Open chat</Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
        {list.length ? null : <Text style={{ textAlign: 'center', paddingVertical: 30, fontFamily: font.geist400, fontSize: 15, color: c.muted }}>No members found.</Text>}
      </ScrollView>
    </Sheet>
  );
}
