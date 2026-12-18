import React from 'react';
import { View } from 'react-native';
import { Host, Menu, Button, Divider, RNHostView } from '@expo/ui/swift-ui';
import type { MenuItem } from '@/ui/ContextMenu';

// The three dots menu of iOS itself (a UIMenu through Expo UI): tap the dots and the system stretches the button into the menu on liquid glass, the way every iOS app does.
// This file is only used on iOS (NativeMenu.tsx is the web and Android stub), so a caller shows this when `hasNativeMenu` is true and its own button otherwise.
export const hasNativeMenu = true;

// SF Symbol for a row, from the words in its label
function symbol(label: string): string | undefined {
  const l = label.toLowerCase();
  if (/change time|time/.test(l)) return 'clock';
  if (/note/.test(l)) return 'note.text';
  if (/workout tip|tip/.test(l)) return 'lightbulb';
  if (/copy (to|from)/.test(l)) return 'doc.on.doc';
  if (/profile/.test(l)) return 'person.crop.circle';
  if (/unmute/.test(l)) return 'bell';
  if (/mute/.test(l)) return 'bell.slash';
  if (/unread/.test(l)) return 'envelope.badge';
  if (/disable chat/.test(l)) return 'xmark.bubble';
  if (/enable chat/.test(l)) return 'bubble.left';
  if (/take a photo|camera/.test(l)) return 'camera';
  if (/library/.test(l)) return 'photo.on.rectangle';
  if (/delete|remove/.test(l)) return 'trash';
  if (/unpin/.test(l)) return 'pin.slash';
  if (/pin/.test(l)) return 'pin';
  if (/details|info/.test(l)) return 'info.circle';
  if (/rename/.test(l)) return 'character.cursor.ibeam'; // the box with an A and a cursor, as iOS draws Rename
  if (/edit/.test(l)) return 'pencil';
  if (/replace|swap/.test(l)) return 'arrow.triangle.2.circlepath';
  if (/duplicate|copy/.test(l)) return 'plus.square.on.square';
  if (/move up|up/.test(l)) return 'arrow.up';
  if (/move down|down/.test(l)) return 'arrow.down';
  if (/attach|send/.test(l)) return 'paperplane';
  if (/call/.test(l)) return 'phone';
  if (/chat|message/.test(l)) return 'message';
  if (/cheat/.test(l)) return 'fork.knife';
  if (/rest/.test(l)) return 'moon';
  if (/add|insert|new/.test(l)) return 'plus';
  return undefined;
}

export function NativeMenu({ items, width = 44, height = 44, children }: { items: MenuItem[]; width?: number; height?: number; children: React.ReactNode }) {
  const rows: React.ReactNode[] = [];
  items.forEach((it) => {
    if (it.dividerBefore) rows.push(<Divider key={'d' + it.label} />);
    rows.push(<Button key={it.label} label={it.label} systemImage={symbol(it.label) as never} role={it.danger ? 'destructive' : undefined} onPress={it.off ? undefined : it.onPress} />);
  });
  return (
    <Host style={{ width, height }}>
      <Menu label={<RNHostView matchContents><View style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>{children}</View></RNHostView>}>
        {rows}
      </Menu>
    </Host>
  );
}
