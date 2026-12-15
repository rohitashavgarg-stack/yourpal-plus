import React, { useState } from 'react';
import { FlatList, Keyboard, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowUp, Bell, BellOff, ChevronLeft, Ellipsis, Mail, MessageSquareOff, Plus, UserRound } from 'lucide-react-native';
import { c, font, fontSizes, radii } from '@/theme/tokens';
import { memberById, useStore } from '@/state/store';
import { thread as seed, Msg } from '@/mock/data';
import { Avatar, Txt } from '@/ui/primitives';
import { GlassBtn, GlassFace } from '@/ui/Shell';
import { ContextMenu, type MenuItem } from '@/ui/ContextMenu';
import { NativeMenu, hasNativeMenu } from '@/ui/NativeMenu';
import { GlassBackdrop, ProgressiveBlur } from '@/ui/Glass';

const PAGE = c.bg; // the chat page follows the app (dark)
const SOFT = c.surface2; // the field, the buttons and the member's bubbles
const DARK = c.ink;
const GREY = c.muted;
const lift = { shadowColor: c.shadow, shadowOpacity: 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 3 } as const;

// The message bar of the member app's chat (ChatBar): a glass round button, a glass pill with the field, and a glass send button inside it.
function GlassBtnFace({ children }: { children: React.ReactNode }) {
  return (
    <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }}>
      <GlassFace radius={22} />
      {children}
    </View>
  );
}

function ChatBar({ value, onChangeText, placeholder, onSend, onLeft, bottomInset, lift = 0 }: { value: string; onChangeText: (t: string) => void; placeholder: string; onSend: () => void; onLeft: () => void; lift?: number; bottomInset: number }) {
  const canSend = !!value.trim();
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: lift, zIndex: 10, paddingTop: 10, paddingHorizontal: 12, paddingBottom: bottomInset + 10 }}>
      <ProgressiveBlur height={bottomInset + 86} edge="bottom" />
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Attach"
          onPress={onLeft}
          style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}
        >
          <GlassBackdrop radius={23} tint="rgba(255,255,255,0.1)" />
          <View style={{ zIndex: 2 }}><Plus size={22} color={DARK} /></View>
        </Pressable>
        <View style={{ flex: 1, minWidth: 0, borderRadius: radii.card, overflow: 'hidden' }}>
          <GlassBackdrop radius={radii.card} tint="rgba(255,255,255,0.1)" />
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, paddingLeft: 16, paddingRight: 4, zIndex: 2 }}>
            <TextInput
              value={value}
              onChangeText={onChangeText}
              placeholder={placeholder}
              placeholderTextColor={c.muted}
              accessibilityLabel={placeholder}
              returnKeyType="send"
              onSubmitEditing={onSend}
              style={{ flex: 1, minWidth: 0, minHeight: 46, paddingTop: Platform.OS === 'ios' ? 12 : 11, paddingBottom: 11, paddingHorizontal: 4, fontFamily: font.geist500, fontSize: 16, lineHeight: 22, color: DARK, outlineStyle: 'none' } as never}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send"
              disabled={!canSend}
              onPress={onSend}
              style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', marginBottom: 4, overflow: 'hidden', backgroundColor: canSend ? c.btn : c.accentFill }}
            >
              <View style={{ zIndex: 2 }}>
                <ArrowUp size={20} strokeWidth={2.4} color={canSend ? c.white : c.accent} />
              </View>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

export default function Thread() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const m = memberById(id as string);
  const { showToast } = useStore();
  const ins = useSafeAreaInsets();
  const first = m.name.split(' ')[0];
  const [msgs, setMsgs] = useState<Msg[]>(seed);
  const [text, setText] = useState('');
  const [options, setOptions] = useState(false);
  const [muted, setMuted] = useState(false);
  const [disabled, setDisabled] = useState(false); // chat switched off for this member
  const menuItems: MenuItem[] = [
    { label: 'View profile', Icon: UserRound, onPress: () => { setOptions(false); router.push('/member/' + m.id); } },
    { label: muted ? 'Unmute chat' : 'Mute chat', Icon: muted ? Bell : BellOff, onPress: () => { setOptions(false); setMuted(!muted); showToast(muted ? 'Chat unmuted' : 'Chat muted'); } },
    { label: 'Mark as unread', Icon: Mail, onPress: () => { setOptions(false); showToast('Marked as unread'); } },
    { label: disabled ? 'Enable chat' : 'Disable chat', Icon: MessageSquareOff, dividerBefore: true, danger: !disabled, onPress: () => { setOptions(false); setDisabled(!disabled); showToast(disabled ? 'Chat enabled' : 'Chat disabled for ' + first); } },
  ];
  // the keyboard's height: the message bar rides on top of it (the bar is absolutely placed, so padding on the page would not lift it)
  const [kb, setKb] = useState(0);
  React.useEffect(() => {
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillChangeFrame' : 'keyboardDidShow', (e) => setKb(Math.max(0, e.endCoordinates.height)));
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setKb(0));
    return () => { show.remove(); hide.remove(); };
  }, []);
  const send = () => {
    if (!text.trim()) return;
    setMsgs((s) => [...s, { id: `n${s.length}`, from: 'trainer', text: text.trim() }]);
    setText('');
  };
  const data = [...msgs].reverse();
  const headH = ins.top + 8 + 58 + 18 + 14; // the floating header
  const footH = Math.max(ins.bottom, 0) + 66; // the floating message bar
  return (
    <View style={{ flex: 1, backgroundColor: PAGE }}>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10, paddingTop: ins.top + 8, paddingBottom: 10, alignItems: 'center' }}>
        <ProgressiveBlur height={headH + 28} edge="top" />
        <View accessibilityLabel={m.name} style={{ alignItems: 'center' }}>
          <View style={{ borderRadius: 32, borderWidth: 2, borderColor: PAGE }}>
            <Avatar name={m.name} size={58} />
          </View>
          <View style={{ marginTop: -12, height: 30, paddingHorizontal: 14, borderRadius: 15, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <GlassBackdrop radius={15} tint="rgba(255,255,255,0.1)" />
            <Text accessibilityRole="header" style={{ fontFamily: font.geist600, fontSize: fontSizes.md, lineHeight: 20, color: DARK, zIndex: 2 }}>{m.name}</Text>
          </View>
        </View>
        <Text style={{ marginTop: 4, fontFamily: font.geist400, fontSize: 12.5, lineHeight: 18, color: GREY }}>{m.pt ? 'PT member' : 'Floor member'}</Text>
        <View style={{ position: 'absolute', left: 16, top: ins.top + 8 }}>
          <GlassBtn label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/chat'))}><ChevronLeft size={20} color={DARK} /></GlassBtn>
        </View>
        <View style={{ position: 'absolute', right: 16, top: ins.top + 8 }}>
          {hasNativeMenu ? (
            <NativeMenu items={menuItems}>
              <GlassBtnFace><Ellipsis size={20} color={DARK} /></GlassBtnFace>
            </NativeMenu>
          ) : (
            <GlassBtn label="Chat options" onPress={() => setOptions((v) => !v)}><Ellipsis size={20} color={DARK} /></GlassBtn>
          )}
        </View>
      </View>
      <FlatList
        inverted
        data={data}
        keyExtractor={(i) => i.id}
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: (kb > 0 ? 66 + kb : footH) + 12, paddingBottom: headH + 12, gap: 12 }}
        ListFooterComponent={<View style={{ height: 8 }} />}
        renderItem={({ item, index }) =>
          item.from === 'system' ? (
            <Text style={{ textAlign: 'center', fontFamily: font.geist400, fontSize: fontSizes.sm, lineHeight: 19, paddingVertical: 6, color: GREY }}>{item.text}</Text>
          ) : (
            <View style={{ alignSelf: item.from === 'trainer' ? 'flex-end' : 'flex-start', maxWidth: '86%', flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
              {item.from === 'member' ? (
                <View style={{ width: 32 }}>
                  {/* the photo sits beside the last message of a run of the member's messages */}
                  {!(data[index - 1] && data[index - 1].from === 'member') ? <Avatar name={m.name} size={32} /> : null}
                </View>
              ) : null}
              <View
                style={{
                  flexShrink: 1,
                  backgroundColor: item.from === 'trainer' ? c.btn : SOFT,
                  borderRadius: radii.lg,
                  borderBottomRightRadius: item.from === 'trainer' ? 4 : radii.lg,
                  borderBottomLeftRadius: item.from === 'member' ? 4 : radii.lg,
                  paddingVertical: 12,
                  paddingHorizontal: 14,
                }}
              >
                <Text style={{ fontFamily: font.geist400, fontSize: fontSizes.base, lineHeight: 23, color: item.from === 'trainer' ? c.white : DARK }}>{item.text}</Text>
              </View>
            </View>
          )
        }
      />
      {options && !hasNativeMenu ? (
        <>
          <Pressable accessibilityLabel="Close menu" onPress={() => setOptions(false)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 40 }} />
          <ContextMenu morph={{ top: ins.top + 8, right: 16, size: 44, radius: 22 }} onClose={() => setOptions(false)} items={menuItems} />
        </>
      ) : null}
      {disabled ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: kb, zIndex: 10, paddingTop: 12, paddingHorizontal: 16, paddingBottom: (kb > 0 ? 0 : Math.max(ins.bottom, 0)) + 12, gap: 10, alignItems: 'center' }}>
          <ProgressiveBlur height={Math.max(ins.bottom, 0) + 130} edge="bottom" />
          <Txt variant="sub" style={{ textAlign: 'center', color: GREY }}>Chat is disabled. You and {first} can’t send messages until you enable it.</Txt>
          <Pressable accessibilityRole="button" accessibilityLabel="Enable chat" onPress={() => { setDisabled(false); showToast('Chat enabled'); }} style={{ height: 48, alignSelf: 'stretch', borderRadius: 24, backgroundColor: SOFT, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: font.geist600, fontSize: 15, color: DARK }}>Enable chat</Text>
          </Pressable>
        </View>
      ) : (
        <ChatBar value={text} onChangeText={setText} placeholder={`Message ${first}`} onSend={send} onLeft={() => showToast('Attachments are next')} bottomInset={kb > 0 ? 0 : Math.max(ins.bottom, 0)} lift={kb} />
      )}
    </View>
  );
}
